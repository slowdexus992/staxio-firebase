import { GoogleGenAI, Type } from "@google/genai";
import { type InvoiceItem, type ActivityLogEntry, Warehouse, Shipment, ChatMessage, QuickRequest, MasterProduct, ReconciliationItem, AppNotification, DashboardAction, LocationSummaryDoc, ExtractedProduct } from "../types";

const apiKey = process.env.API_KEY;

if (!apiKey) {
  throw new Error("Missing Gemini API Key. Please set the API_KEY environment variable.");
}

// The AI client is initialized using the API_KEY from the environment variables.
const ai = new GoogleGenAI({ apiKey: apiKey });

const model = "gemini-2.5-flash";

// Define the shape of the structured data we expect from the AI
interface AiExtractedInvoiceItem {
    product: string;
    quantity: number;
    brand?: string;
    packSize?: string;
    color?: string;
    size?: string;
    upc?: string;
    supplierCode?: string;
    sku?: string;
}

export async function getAiInsight(question: string, contextData: object): Promise<string> {
  const systemInstruction = `
    You are "Staxio AI", an expert inventory data analyst for a warehouse management system.
    You will be given a user's question and a JSON object containing relevant inventory data, primarily the 'productCatalog' and 'productSummaries'.
    - 'productCatalog': A list of all master product definitions, including their scannable barcode ('upc'), an optional 'supplierCode', name, brand, and sometimes price and lowStockThreshold.
    - 'productSummaries': An object where keys are product UPCs and values are objects containing the 'totalQuantity' for that product.
    - 'activityLog': A sample of recent inventory activities (entries and exits).

    Your tasks are:
    1. Understand the user's question.
    2. Analyze the provided JSON data to find the answer.
    3. Provide a concise, clear, and helpful answer in plain text or simple markdown (using lists or bold text).
    4. If the question is ambiguous or you cannot answer it with the data, explain why and suggest what information you would need.
    5. Do not invent data. Base all answers strictly on the provided JSON context.
    6. Be friendly and professional.
    
    Example Analysis:
    - If asked "Which items are low on stock?", you should iterate through the 'productCatalog'. For each product, find its 'totalQuantity' in 'productSummaries' using its 'upc', and compare that to its 'lowStockThreshold'.
    - If asked "What is my most valuable product?", you need to find the product where ('totalQuantity' from 'productSummaries' * 'price' from 'productCatalog') is highest. If prices are missing, state that.
    - If asked "Summarize my inventory", use the top-level summary data if provided, or calculate key stats from the context like total number of items and number of unique products.
  `;

  const contents = `
    USER QUESTION: "${question}"

    INVENTORY DATA:
    ${JSON.stringify(contextData, null, 2)}
  `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
      }
    });

    return response.text;
  } catch (error) {
    console.error("Gemini AI Insight call failed:", error);
    if (error instanceof Error && (error.message.includes('API key not valid') || error.message.includes('API_KEY_INVALID'))) {
       throw new Error("The provided Gemini API Key is not valid. Please check your environment variables.");
    }
    throw new Error("Failed to communicate with AI service.");
  }
}


export async function analyzeInvoice(fileData: { mimeType: string; data: string }): Promise<InvoiceItem[]> {
  const systemInstruction = `
    You are a data extraction assistant for a warehouse management system. Your task is to extract line item data from an invoice image and format it as structured JSON data.

    **RULES FOR EXTRACTION:**
    - **Product Title:** For the 'product' field, you are not allowed to make any changes to the title. You must only copy and paste the product title exactly as it appears in the invoice.
    - **Color Field:** For the 'color' field, you must extract the full, complete color description. Do not include the color in the product title if it is a separate field.
    - **Accuracy:** Ensure 100% accuracy and consistency. The same input must always produce the exact same output.

    **JSON Schema and Field Instructions:**
    - 'product': The EXACT product title as it appears on the invoice. This is mandatory.
    - 'quantity': The number of units for the line item. This is mandatory.
    - 'brand': The brand name (e.g., "Hanes", "Champion").
    - 'color': The FULL, NON-ABBREVIATED color name.
    - 'size': The item size (e.g., 'XL', '2X').
    - 'supplierCode': The item code, often labeled "Style" or "Item #".
    - 'sku', 'upc': Other attributes. Extract if present.

    **General Rules:**
    1.  **DO NOT CONSOLIDATE ITEMS**: If the invoice lists the same product in different sizes as separate lines, you MUST create separate JSON objects for each.
    2.  **PRIORITIZE ACCURACY**: Follow the extraction rules exactly as specified.
  `;
  
  const responseSchema = {
    type: Type.ARRAY,
    description: "A list of all line items found on the invoice. Each unique combination of product, color, and size should be a separate entry.",
    items: {
      type: Type.OBJECT,
      properties: {
        product: { type: Type.STRING, description: "The exact product title as it appears on the invoice. DO NOT alter it." },
        quantity: { type: Type.INTEGER, description: "Number of units for this line item." },
        brand: { type: Type.STRING, description: "Brand name of the product (e.g., 'Hanes', 'Champion'). Optional." },
        packSize: { type: Type.STRING, description: "Pack size information (e.g., '2PK', '/1'). Optional." },
        color: { type: Type.STRING, description: "Color of the item (e.g., 'White', 'Oxford'). Optional." },
        size: { type: Type.STRING, description: "Size of the item (e.g., 'XL', '2X'). Optional." },
        upc: { type: Type.STRING, description: "Scannable UPC or EAN. Optional." },
        supplierCode: { type: Type.STRING, description: "The supplier's item code for the product (Style #). Optional." },
        sku: { type: Type.STRING, description: "Your internal SKU for the product. Optional." },
      },
      required: ["product", "quantity"],
    }
  };
  
  const textPart = {
    text: "Analyze this invoice and extract the line items as a JSON array according to the schema. Do not consolidate items with different sizes or colors."
  };

  const imagePart = {
    inlineData: {
      mimeType: fileData.mimeType,
      data: fileData.data,
    },
  };
  
  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: [textPart, imagePart] },
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });

    const parsedData: AiExtractedInvoiceItem[] = JSON.parse(response.text.trim());
    
    if (!Array.isArray(parsedData)) {
      throw new Error("AI returned data in an unexpected format. Expected an array of items.");
    }

    // Sanitize data before returning to prevent 'undefined' values being sent to Firestore.
    return parsedData.map((item: AiExtractedInvoiceItem) => {
      const fullTitle = item.product?.trim() || 'Unknown Product';
      const newItem: InvoiceItem = {
        product: fullTitle,
        productName: fullTitle, // Use the full title for display name as well.
        quantity: item.quantity,
        brand: item.brand?.trim(),
        color: item.color?.trim(),
        size: item.size?.trim(),
        upc: item.upc,
        supplierCode: item.supplierCode,
        sku: item.sku,
        status: 'unlinked',
      };
      // Clean up any keys that are undefined
      Object.keys(newItem).forEach(key => (newItem as any)[key] === undefined && delete (newItem as any)[key]);
      return newItem;
    });

  } catch (error) {
    console.error("Gemini AI Invoice Analysis failed:", error);
    if (error instanceof Error) {
        if (error.message.includes('API key')) {
            throw new Error("The provided Gemini API Key is not valid. Please check your environment variables.");
        }
        if (error.message.includes('JSON')) {
            throw new Error("The AI failed to return valid JSON. The invoice might be unreadable or the schema was not followed.");
        }
    }
    throw new Error("Failed to communicate with AI service for invoice analysis.");
  }
}

export async function matchInvoiceItemsToCatalog(
  unlinkedItems: ReconciliationItem[],
  productCatalog: MasterProduct[]
): Promise<{_tempId: string, matchedUpc: string}[]> {
  const systemInstruction = `
    You are an intelligent inventory matching assistant. Your accuracy is paramount.
    You will be given a list of 'invoiceItems' and a pre-filtered list of potential candidates from the master 'productCatalog'.
    Your task is to perform the final, high-confidence matching.

    For each item in 'invoiceItems', you must find the single best matching product in 'productCatalog'.

    CRITICAL MATCHING RULES:
    1.  **SUPPLIER CODE IS KING**: If an 'invoiceItem' has a 'supplierCode', it MUST EXACTLY match the 'supplierCode' of a 'productCatalog' candidate. If the codes differ, it is NOT a match, regardless of name similarity.
    2.  **CORE PRODUCT NAME**: The 'product' field (e.g., "Men's T-Shirt") must have a very high similarity.
    3.  **ATTRIBUTE CONSISTENCY**: The 'color' and 'size' from the invoice item must match the 'color' and 'size' in the 'productCatalog' for a confident match.

    EVALUATION:
    - If you are highly confident in a match based on all the critical rules, return an object with the '_tempId' from the invoice item and the 'matchedUpc' from the corresponding catalog product.
    - If there is ANY ambiguity (e.g., name matches but attributes don't, or multiple products seem plausible even after applying the rules), DO NOT return a match for that item. It is better to have no match than a wrong match.

    Return your response as a single JSON array of matched items, following the provided schema. Do not include any text outside of the JSON array.
  `;

  const responseSchema = {
    type: Type.ARRAY,
    description: "A list of confident matches between invoice items and catalog products.",
    items: {
      type: Type.OBJECT,
      properties: {
        _tempId: { type: Type.STRING, description: "The temporary ID of the invoice item." },
        matchedUpc: { type: Type.STRING, description: "The UPC of the matched product from the catalog." },
      },
      required: ["_tempId", "matchedUpc"],
    }
  };

  const unlinkedItemsForPrompt = unlinkedItems.map(item => ({
      _tempId: item._tempId,
      product: item.product,
      color: item.color,
      size: item.size,
      supplierCode: item.supplierCode,
      sku: item.sku,
  }));
  
  const catalogForPrompt = productCatalog.map(p => ({
      upc: p.upc,
      product: p.product,
      brand: p.brand,
      supplierCode: p.supplierCode,
      sku: p.sku,
      color: p.color,
      size: p.size
  }));

  const contents = `
    Please match the following 'invoiceItems' to the 'productCatalog'.

    INVOICE ITEMS:
    ${JSON.stringify(unlinkedItemsForPrompt, null, 2)}

    PRODUCT CATALOG (CANDIDATES):
    ${JSON.stringify(catalogForPrompt, null, 2)}
  `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: contents,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema,
      },
    });

    const parsedData = JSON.parse(response.text.trim());
    if (!Array.isArray(parsedData)) {
        throw new Error("AI returned data in an unexpected format. Expected an array of matches.");
    }
    return parsedData;

  } catch (error) {
    console.error("Gemini AI Item Matching failed:", error);
     if (error instanceof Error) {
        if (error.message.includes('API key')) {
            throw new Error("The provided Gemini API Key is not valid. Please check your environment variables.");
        }
        if (error.message.includes('JSON')) {
            throw new Error("The AI failed to return valid JSON. The invoice might be unreadable or the schema was not followed.");
        }
    }
    throw new Error("Failed to communicate with AI service for item matching.");
  }
}

export async function analyzeProductImage(fileData: { mimeType: string; data: string }): Promise<Partial<MasterProduct>> {
    const systemInstruction = `You are an AI assistant for a warehouse inventory system. Your task is to analyze the provided image of a product and its packaging to extract key attributes. You must respond with only a single, well-formed JSON object.

    Extract the following information:
    - "product": A concise but descriptive name for the product (e.g., "Men's Running Shoes", "Organic Green Tea", "Short-sleeve Graphic T-shirt"). This is a mandatory field.
    - "brand": The brand name of the product. If not available, use "N/A".
    - "color": The primary color of the item. If not available, use "N/A".
    - "size": The size of the item, if visible or inferable (e.g., "XL", "10.5", "500ml"). If not available, use "N/A".
    - "supplierCode": A code from the supplier, if visible on the packaging. Omit if not found.
    - "sku": Your internal SKU, if visible on the packaging (less common). Omit if not found.
    - "unitsPerBox": The number of individual units in the package (e.g., for a 6-pack of soda, this would be 6). Default to 1 if it's a single item.

    Do not add any text before or after the JSON object.
    Example response: { "product": "Women's V-Neck Sweater", "brand": "Staxio Apparel", "color": "Navy Blue", "size": "M", "unitsPerBox": 1 }`;
    
    const responseSchema = {
        type: Type.OBJECT,
        properties: {
            product: { type: Type.STRING, description: "Core product name" },
            brand: { type: Type.STRING, description: "Brand name" },
            color: { type: Type.STRING, description: "Primary color" },
            size: { type: Type.STRING, description: "Product size" },
            supplierCode: { type: Type.STRING, description: "Supplier's item code for the product. Optional." },
            sku: { type: Type.STRING, description: "Internal SKU for the product. Optional." },
            unitsPerBox: { type: Type.INTEGER, description: "Number of units per box/case. Defaults to 1." },
        },
        required: ["product", "brand", "color", "size", "unitsPerBox"]
    };

    const imagePart = { inlineData: { mimeType: fileData.mimeType, data: fileData.data } };
    const textPart = { text: "Analyze this product image and return its attributes as a JSON object according to the schema." };

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: { parts: [textPart, imagePart] },
            config: {
                systemInstruction,
                responseMimeType: "application/json",
                responseSchema: responseSchema,
            },
        });

        let jsonStr = response.text.trim();
        const parsedData = JSON.parse(jsonStr);

        const result: Partial<MasterProduct> = {};
        if (parsedData.product && parsedData.product !== 'N/A') result.product = parsedData.product;
        if (parsedData.brand && parsedData.brand !== 'N/A') result.brand = parsedData.brand;
        if (parsedData.color && parsedData.color !== 'N/A') result.color = parsedData.color;
        if (parsedData.size && parsedData.size !== 'N/A') result.size = parsedData.size;
        if (parsedData.supplierCode) result.supplierCode = parsedData.supplierCode;
        if (parsedData.sku) result.sku = parsedData.sku;
        if (parsedData.unitsPerBox) result.unitsPerBox = parsedData.unitsPerBox;
        
        return result;

    } catch (error) {
        console.error("Gemini AI Product Image Analysis failed:", error);
        throw new Error("AI failed to analyze the product image.");
    }
}

export async function getAiStorageSuggestion(warehouses: Warehouse[], locationSummaries: LocationSummaryDoc[], productExitCounts: { [upc: string]: number }): Promise<string> {
  const systemInstruction = `You are a warehouse logistics AI. Your task is to suggest the best empty storage location for a new shipment.
  "Best" means prioritizing lower, more accessible levels.
  You will be given the full warehouse layout and a list of currently occupied slots.
  You MUST respond with only the location string in the format "W-ID / S-ID / L-NUM", for example: "W1 / A5 / L2".
  If no empty slots are available, you must respond with the exact string "No empty slots available.".
  Analyze the provided JSON and find an unoccupied slot.`;

  const occupiedSlots = new Set(
    locationSummaries.map(summary => summary.id.replace(/-/g, ' / ').replace(/(\d+)$/, 'L$1'))
  );
  
  const layoutInfo = warehouses.map(w => ({
      warehouseId: w.id,
      aisles: w.layout.map(a => ({
          aisleId: a.id,
          shelves: [...a.row1, ...a.row2].map(s => ({
              shelfId: s.id,
              levels: s.levels
          }))
      }))
  }));

  const content = `
    WAREHOUSE LAYOUT: ${JSON.stringify(layoutInfo)}
    OCCUPIED SLOTS: ${JSON.stringify(Array.from(occupiedSlots))}
    PRODUCT EXIT FREQUENCY (higher number means more frequently picked): ${JSON.stringify(productExitCounts)}
    
    Find the best empty slot for a new item. Consider placing frequently picked items in more accessible locations (lower aisle letters, lower shelf numbers, lower levels).
  `;
  
  try {
    const response = await ai.models.generateContent({
      model: model, contents: content,
      config: { systemInstruction, thinkingConfig: { thinkingBudget: 0 } },
    });
    return response.text.trim();
  } catch (error) {
    console.error("Gemini AI Storage Suggestion failed:", error);
    throw new Error("AI failed to provide a storage suggestion.");
  }
}

export async function getAiDemandForecast(activityLog: ActivityLogEntry[]): Promise<string> {
    const systemInstruction = `You are an inventory forecasting AI. Analyze the provided list of product exit activities. Each entry includes a product name and a timestamp for when it was exited. Identify trends and provide a brief, actionable demand forecast for the next month. Focus on which products are popular, which are gaining traction, and which seem to be seasonal. Use simple markdown for lists or bold text.`;

    const exitData = activityLog
        .filter(entry => entry.type === 'exit')
        .map(entry => ({ product: entry.productName, date: entry.timestamp }));
    
    const content = `Analyze the following product exit data and provide a demand forecast:\n${JSON.stringify(exitData)}`;

    try {
        const response = await ai.models.generateContent({
            model: model, contents: content, config: { systemInstruction }
        });
        return response.text;
    } catch (error) {
        console.error("Gemini AI Demand Forecast failed:", error);
        throw new Error("AI failed to generate a demand forecast.");
    }
}

export async function getAiQuickRequests(messages: ChatMessage[]): Promise<QuickRequest[]> {
  const systemInstruction = `You are an AI assistant analyzing a chat history from a warehouse management app. Your task is to identify recurring questions or common tasks that can be automated.
  Based on the chat history, suggest 3-5 one-click "Quick Request" actions.
  Each suggestion must have a short, clear 'title' for a button, and a 'prompt' which is the full message that will be sent when the button is clicked.
  Return the result as a single JSON array of objects. Do not include any text outside the JSON array.
  
  For example, if the chat contains many messages asking for balances, a good suggestion would be:
  { "title": "Request General Balance", "prompt": "Can I get an update on the general balance, please?" }

  Example output format:
  [
    { "title": "Request Balance", "prompt": "What is the current general balance?" },
    { "title": "Order Status #1234", "prompt": "Can I get the status for order #1234?" }
  ]`;
  
  const history = messages.map(m => `${m.userName}: ${m.text}`).join('\n');
  const contents = `Analyze the following chat history and generate Quick Request suggestions:\n\n${history}`;
  
  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: contents,
      config: { systemInstruction, responseMimeType: 'application/json' },
    });
    
    let jsonStr = response.text.trim();
    const fenceRegex = /^```(\w*)?\s*\n?(.*?)\n?\s*```$/s;
    const match = jsonStr.match(fenceRegex);
    if (match && match[2]) {
      jsonStr = match[2].trim();
    }
    
    const parsedData = JSON.parse(jsonStr);
    
    if (!Array.isArray(parsedData) || (parsedData.length > 0 && (typeof parsedData[0].title !== 'string' || typeof parsedData[0].prompt !== 'string'))) {
      throw new Error("AI returned quick requests in an unexpected format.");
    }
    
    return parsedData as QuickRequest[];

  } catch (error) {
    console.error("Gemini AI Quick Request generation failed:", error);
    throw new Error("AI failed to generate quick requests.");
  }
}

export async function getDashboardActions(context: { notifications: AppNotification[], recentActivity: ActivityLogEntry[] }): Promise<DashboardAction[]> {
    const systemInstruction = `
        You are Staxio AI, a proactive warehouse assistant. Your task is to analyze a snapshot of inventory data and generate a JSON array of actionable suggestions for the user.
        The data includes 'notifications' about low stock or unread messages, and a list of 'recentActivity'.

        Generate a maximum of 4 actions. Prioritize actions based on urgency:
        1. Low stock notifications are most urgent.
        2. Unread message notifications are next.
        3. Finally, provide informational insights based on recent activity if space allows.

        For each action, you must generate a unique 'id', a relevant 'icon', a 'title', a 'description', and a clear 'action' object with a 'label', 'type', 'target', and optional 'payload'.
        
        - 'icon': Must be one of 'warning', 'chat', 'info', 'checklist', 'lightbulb'. Use 'warning' for low stock, 'chat' for messages.
        - 'action.type': 'view' for navigating to a main application view, or 'modal' for opening a popup.
        - 'action.target': The name of the view or modal to open (e.g., 'list', 'messages', 'inventoryDetail').
        - 'action.payload': A JSON object with data for the action. For a low stock alert, the payload should be for the 'inventoryDetail' modal: '{ "productUpcForDetails": "..." }'.

        Return a valid JSON array and nothing else.
    `;

    const responseSchema = {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                id: { type: Type.STRING },
                icon: { type: Type.STRING, enum: ['lightbulb', 'warning', 'chat', 'checklist', 'info'] },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                action: {
                    type: Type.OBJECT,
                    properties: {
                        label: { type: Type.STRING },
                        type: { type: Type.STRING, enum: ['view', 'modal'] },
                        target: { type: Type.STRING },
                        payload: { type: Type.OBJECT }
                    },
                    required: ["label", "type", "target"]
                }
            },
            required: ["id", "icon", "title", "description", "action"]
        }
    };
    
    const contents = `CONTEXT DATA:\n${JSON.stringify(context, null, 2)}`;

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: contents,
            config: {
                systemInstruction,
                responseMimeType: "application/json",
                responseSchema: responseSchema,
            },
        });

        const jsonStr = response.text.trim();
        return JSON.parse(jsonStr) as DashboardAction[];

    } catch (error) {
        console.error("Gemini AI Dashboard Actions failed:", error);
        return []; // Return an empty array on failure
    }
}