

import React, { useState, useEffect, useRef } from 'react';
import { type MasterProduct } from '../types';
import { ArrowUpTrayIcon, ArchiveBoxIcon } from './Icons';
import { Spinner } from './Spinner';
import { uploadImage } from '../services/firebase';
import { MANUAL_ENTRY_PLACEHOLDER } from '../constants';

interface EditMasterProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (itemData: MasterProduct) => void;
  productToEdit: Partial<MasterProduct> | null;
  isCreating?: boolean;
}

export const EditMasterProductModal: React.FC<EditMasterProductModalProps> = ({ isOpen, onClose, onSubmit, productToEdit, isCreating }) => {
  const [upc, setUpc] = useState('');
  const [supplierCode, setSupplierCode] = useState('');
  const [sku, setSku] = useState('');
  const [product, setProduct] = useState('');
  const [brand, setBrand] = useState('');
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [price, setPrice] = useState<number | ''>('');
  const [lowStockThreshold, setLowStockThreshold] = useState<number | ''>('');
  const [unitsPerBox, setUnitsPerBox] = useState<number | ''>('');
  const [error, setError] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>('');
  const [isUploading, setIsUploading] = useState(false);
  
  const productInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const isEditing = !!productToEdit?.upc && !isCreating;

  useEffect(() => {
    if (isOpen) {
      setUpc(productToEdit?.upc || '');
      setSupplierCode(productToEdit?.supplierCode || '');
      setSku(productToEdit?.sku || '');
      setProduct(productToEdit?.product || '');
      setBrand(productToEdit?.brand || '');
      setColor(productToEdit?.color || '');
      setSize(productToEdit?.size || '');
      setPrice(productToEdit?.price || '');
      setLowStockThreshold(productToEdit?.lowStockThreshold || '');
      setUnitsPerBox(productToEdit?.unitsPerBox || '');
      setImageDataUrl(productToEdit?.imageUrl);
      setError('');
      setIsUploading(false);
      setTimeout(() => productInputRef.current?.focus(), 100);
    }
  }, [isOpen, productToEdit]);

  if (!isOpen) return null;

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (loadEvent) => {
      if (!loadEvent.target?.result) return;
      const dataUrl = loadEvent.target.result as string;

      setIsUploading(true);
      setError('');
      try {
        const uploadedUrl = await uploadImage(dataUrl);
        setImageDataUrl(uploadedUrl);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Image upload failed.');
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!product.trim() || !upc.trim() || !unitsPerBox || unitsPerBox <= 0) {
      setError('Product Name, UPC, and a valid Units per Box are required.');
      return;
    }
    onSubmit({
      upc: upc.trim(),
      supplierCode: supplierCode.trim() || undefined,
      sku: sku.trim() || undefined,
      product: product.trim(),
      brand: brand.trim() || 'N/A',
      color: color.trim() || 'N/A',
      size: size.trim() || 'N/A',
      price: price ? Number(price) : undefined,
      lowStockThreshold: lowStockThreshold ? Number(lowStockThreshold) : undefined,
      unitsPerBox: Number(unitsPerBox),
      imageUrl: imageDataUrl,
    });
  };
  
  const inputClass = "w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 border-2 border-transparent rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent";
  const disabledInputClass = "w-full px-4 py-3 bg-gray-200 dark:bg-gray-800 border-2 border-transparent rounded-lg text-gray-500 dark:text-gray-400 cursor-not-allowed";

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
      aria-labelledby="edit-master-product-title"
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl p-6 sm:p-8 transform transition-all max-h-[90vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex-shrink-0">
            <h2 id="edit-master-product-title" className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{isEditing ? 'Edit Master Product' : 'Define New Product'}</h2>
        </div>
        <form onSubmit={handleSubmit} className="overflow-y-auto pr-2 flex-grow mt-6">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="w-full md:w-1/3">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Image</label>
              <input type="file" accept="image/*" ref={imageInputRef} onChange={handleImageSelect} className="hidden" disabled={isUploading} />
              <div className="aspect-square w-full bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center cursor-pointer group relative overflow-hidden" onClick={() => !isUploading && imageInputRef.current?.click()}>
                {isUploading ? (
                    <div className="flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
                        <Spinner className="w-8 h-8"/>
                        <span className="mt-2 text-sm font-semibold">Uploading...</span>
                    </div>
                ) : imageDataUrl && imageDataUrl !== MANUAL_ENTRY_PLACEHOLDER ? (
                    <img src={imageDataUrl} alt="Product" className="w-full h-full object-cover rounded-lg"/>
                ) : (
                    <div className="text-center text-gray-400 p-4">
                        <ArchiveBoxIcon className="w-12 h-12 mx-auto" />
                        <span className="text-sm mt-2 block">No Image</span>
                    </div>
                )}
                {!isUploading && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity">
                        <ArrowUpTrayIcon className="w-8 h-8" />
                    </div>
                )}
              </div>
            </div>
            <div className="flex-grow space-y-4">
              <div>
                <label htmlFor="edit-master-upc" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">UPC (Barcode) <span className="text-red-500">*</span></label>
                <input id="edit-master-upc" type="text" value={upc} onChange={e => setUpc(e.target.value)} className={isEditing || (isCreating && !!productToEdit?.upc) ? disabledInputClass : inputClass} placeholder="Scan or enter UPC" disabled={isEditing || (isCreating && !!productToEdit?.upc)} />
              </div>
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                   <div>
                      <label htmlFor="edit-master-supplierCode" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Supplier Code</label>
                      <input id="edit-master-supplierCode" type="text" value={supplierCode} onChange={e => setSupplierCode(e.target.value)} className={inputClass} placeholder="Supplier's product code" />
                  </div>
                  <div>
                      <label htmlFor="edit-master-sku" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">SKU</label>
                      <input id="edit-master-sku" type="text" value={sku} onChange={e => setSku(e.target.value)} className={inputClass} placeholder="Your internal SKU" />
                  </div>
              </div>
              <div>
                <label htmlFor="edit-master-product" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Product Name <span className="text-red-500">*</span></label>
                <input id="edit-master-product" ref={productInputRef} type="text" value={product} onChange={e => setProduct(e.target.value)} className={inputClass} placeholder="e.g., Premium Widgets" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="edit-master-brand" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Brand</label>
                    <input id="edit-master-brand" type="text" value={brand} onChange={e => setBrand(e.target.value)} className={inputClass} placeholder="e.g., Acme Corp." />
                  </div>
                  <div>
                    <label htmlFor="edit-master-color" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Color</label>
                    <input id="edit-master-color" type="text" value={color} onChange={e => setColor(e.target.value)} className={inputClass} placeholder="e.g., Royal Blue" />
                  </div>
              </div>
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="edit-master-size" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Size</label>
                    <input id="edit-master-size" type="text" value={size} onChange={e => setSize(e.target.value)} className={inputClass} placeholder="e.g., XL, 10.5" />
                  </div>
                  <div>
                    <label htmlFor="edit-master-price" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Unit Price ($)</label>
                    <input id="edit-master-price" type="number" value={price} onChange={e => setPrice(e.target.value === '' ? '' : Number(e.target.value))} min="0" step="0.01" className={inputClass} placeholder="e.g., 19.99" />
                  </div>
              </div>
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                      <label htmlFor="edit-master-unitsPerBox" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Units per Box <span className="text-red-500">*</span></label>
                      <input id="edit-master-unitsPerBox" type="number" value={unitsPerBox} onChange={e => setUnitsPerBox(e.target.value === '' ? '' : Number(e.target.value))} min="1" className={inputClass} placeholder="e.g., 24" />
                  </div>
                  <div>
                      <label htmlFor="edit-master-lowStockThreshold" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Low Stock Threshold</label>
                      <input id="edit-master-lowStockThreshold" type="number" value={lowStockThreshold} onChange={e => setLowStockThreshold(e.target.value === '' ? '' : Number(e.target.value))} min="0" className={inputClass} placeholder="Optional" />
                  </div>
              </div>
            </div>
          </div>
           {error && <p className="mt-4 text-sm text-center text-red-600 dark:text-red-400">{error}</p>}
        </form>
        <div className="mt-8 flex justify-end space-x-4 flex-shrink-0">
          <button type="button" onClick={onClose} className="px-6 py-2 font-semibold text-gray-700 dark:text-gray-200 bg-transparent rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-400 active:scale-95 transition-transform">
            Cancel
          </button>
          <button type="button" onClick={handleSubmit} className="px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-opacity-75 active:scale-95 transition-transform">
            {isEditing ? 'Save Changes' : 'Add to Catalog'}
          </button>
        </div>
      </div>
    </div>
  );
};