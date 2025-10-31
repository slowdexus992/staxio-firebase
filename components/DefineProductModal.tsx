

import React, { useState, useEffect, useRef } from 'react';
import { type MasterProduct } from '../types';

type ViewState = 'shipmentList' | 'barcodeScanner' | 'multiScan' | 'scanToAdd' | 'invoiceReconciliation';

interface DefineProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (itemData: MasterProduct, fromView: ViewState) => void;
  barcode: string | null;
  fromView: ViewState;
}

export const DefineProductModal: React.FC<DefineProductModalProps> = ({ isOpen, onClose, onSubmit, barcode, fromView }) => {
  const [product, setProduct] = useState('');
  const [brand, setBrand] = useState('');
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [supplierCode, setSupplierCode] = useState('');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState<number | ''>('');
  const [lowStockThreshold, setLowStockThreshold] = useState<number | ''>('');
  const [unitsPerBox, setUnitsPerBox] = useState<number | ''>(1);
  const [error, setError] = useState('');
  const productInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setProduct('');
      setBrand('');
      setColor('');
      setSize('');
      setSupplierCode('');
      setSku('');
      setPrice('');
      setLowStockThreshold('');
      setUnitsPerBox(1);
      setError('');
      setTimeout(() => productInputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  if (!isOpen || !barcode) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!product.trim() || !unitsPerBox || unitsPerBox <= 0) {
      setError('Product Name and a valid Units per Box are required.');
      return;
    }
    onSubmit({
      upc: barcode,
      supplierCode: supplierCode.trim() || undefined,
      sku: sku.trim() || undefined,
      product: product.trim(),
      brand: brand.trim() || 'N/A',
      color: color.trim() || 'N/A',
      size: size.trim() || 'N/A',
      price: price ? Number(price) : undefined,
      lowStockThreshold: lowStockThreshold ? Number(lowStockThreshold) : undefined,
      unitsPerBox: Number(unitsPerBox),
    }, fromView);
  };
  
  const inputClass = "w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 border-2 border-transparent rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent";

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg p-6 sm:p-8 transform transition-all max-h-[90vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex-shrink-0">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Define New Product</h2>
            <p className="text-gray-500 dark:text-gray-400 font-mono bg-gray-100 dark:bg-gray-900/50 inline-block px-2 py-1 rounded-md">UPC: {barcode}</p>
        </div>
        <form onSubmit={handleSubmit} className="overflow-y-auto pr-2 flex-grow mt-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="product" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Product Name <span className="text-red-500">*</span></label>
              <input id="product" ref={productInputRef} type="text" value={product} onChange={e => setProduct(e.target.value)} className={inputClass} placeholder="e.g., Premium Widgets" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="brand" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Brand</label>
                  <input id="brand" type="text" value={brand} onChange={e => setBrand(e.target.value)} className={inputClass} placeholder="e.g., Acme Corp." />
                </div>
                <div>
                  <label htmlFor="supplierCode" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Supplier Code</label>
                  <input id="supplierCode" type="text" value={supplierCode} onChange={e => setSupplierCode(e.target.value)} className={inputClass} placeholder="Supplier's product code" />
                </div>
            </div>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <div>
                    <label htmlFor="sku" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">SKU</label>
                    <input id="sku" type="text" value={sku} onChange={e => setSku(e.target.value)} className={inputClass} placeholder="Your internal SKU" />
                </div>
                <div>
                  <label htmlFor="color" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Color</label>
                  <input id="color" type="text" value={color} onChange={e => setColor(e.target.value)} className={inputClass} placeholder="e.g., Royal Blue" />
                </div>
            </div>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="size" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Size</label>
                  <input id="size" type="text" value={size} onChange={e => setSize(e.target.value)} className={inputClass} placeholder="e.g., XL, 10.5" />
                </div>
                 <div>
                    <label htmlFor="define-units" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Units per Box <span className="text-red-500">*</span></label>
                    <input id="define-units" type="number" value={unitsPerBox} onChange={e => setUnitsPerBox(e.target.value === '' ? '' : Number(e.target.value))} min="1" className={inputClass} placeholder="e.g., 24" />
                </div>
            </div>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="price" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Unit Price</label>
                  <input id="price" type="number" value={price} onChange={e => setPrice(e.target.value === '' ? '' : Number(e.target.value))} min="0" step="0.01" className={inputClass} placeholder="e.g., 19.99" />
                </div>
                <div>
                  <label htmlFor="lowStockThreshold" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Low Stock Threshold</label>
                  <input id="lowStockThreshold" type="number" value={lowStockThreshold} onChange={e => setLowStockThreshold(e.target.value === '' ? '' : Number(e.target.value))} min="0" className={inputClass} placeholder="Optional" />
                </div>
            </div>
          </div>
           {error && <p className="mt-4 text-sm text-center text-red-600 dark:text-red-400">{error}</p>}
        </form>
        <div className="mt-8 flex justify-end space-x-4 flex-shrink-0">
          <button type="button" onClick={onClose} className="px-6 py-2 font-semibold text-gray-700 dark:text-gray-200 bg-transparent rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
            Cancel
          </button>
          <button type="button" onClick={handleSubmit} className="px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700">
            Save & Add to Inventory
          </button>
        </div>
      </div>
    </div>
  );
};