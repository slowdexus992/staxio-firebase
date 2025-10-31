import React, { useState, useCallback } from 'react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { exportToCsv } from '../services/csvService';
import { useToast } from '../contexts/ToastContext';
import { Spinner } from './Spinner';
import { DocumentTextIcon, ArrowDownTrayIcon } from './Icons';

interface ReportCardProps {
  title: string;
  description: string;
  onGenerate: () => void;
  isLoading: boolean;
  requiresDate?: boolean;
  startDate?: string;
  endDate?: string;
  onStartDateChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onEndDateChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const ReportCard: React.FC<ReportCardProps> = ({ title, description, onGenerate, isLoading, requiresDate, startDate, endDate, onStartDateChange, onEndDateChange }) => (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <div className="flex items-start gap-4">
            <div className="flex-shrink-0 bg-primary-100 dark:bg-primary-900/50 p-3 rounded-lg">
                <DocumentTextIcon className="w-6 h-6 text-primary-600 dark:text-primary-400" />
            </div>
            <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">{title}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{description}</p>
            </div>
        </div>

        {requiresDate && onStartDateChange && onEndDateChange && (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="start-date" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Start Date</label>
                    <input type="date" id="start-date" value={startDate} onChange={onStartDateChange} className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm" />
                </div>
                <div>
                    <label htmlFor="end-date" className="block text-sm font-medium text-gray-700 dark:text-gray-300">End Date</label>
                    <input type="date" id="end-date" value={endDate} onChange={onEndDateChange} className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm" />
                </div>
            </div>
        )}

        <div className="mt-6 text-right">
            <button
                onClick={onGenerate}
                disabled={isLoading}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:bg-primary-400"
            >
                {isLoading ? <Spinner className="w-5 h-5 mr-2" /> : <ArrowDownTrayIcon className="w-5 h-5 mr-2" />}
                {isLoading ? 'Generating...' : 'Generate & Download CSV'}
            </button>
        </div>
    </div>
);


const ReportsView: React.FC = () => {
    const {
        productCatalog,
        getAllInventoryItems,
        getActivityLogByDateRange,
    } = useWorkspace();
    
    const { addToast } = useToast();
    const [loadingReport, setLoadingReport] = useState<string | null>(null);

    const today = new Date().toISOString().split('T')[0];
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const [startDate, setStartDate] = useState(thirtyDaysAgo);
    const [endDate, setEndDate] = useState(today);

    const handleGenerateInventoryReport = useCallback(async () => {
        setLoadingReport('inventory');
        try {
            const items = await getAllInventoryItems();
            if (items.length === 0) {
                addToast('No inventory data to export.', 'info');
                setLoadingReport(null);
                return;
            }
            const dataToExport = items.map(item => {
                const productInfo = productCatalog.find(p => p.upc === item.upc);
                return {
                    'ItemID': item.id,
                    'UPC': item.upc,
                    'Product Name': productInfo?.product || 'N/A',
                    'Brand': productInfo?.brand || 'N/A',
                    'Color': productInfo?.color || 'N/A',
                    'Size': productInfo?.size || 'N/A',
                    'Quantity': item.quantity,
                    'Status': item.status,
                    'Warehouse': item.location?.warehouseId || 'Unassigned',
                    'Shelf': item.location?.shelfId || 'Unassigned',
                    'Level': item.location?.level || 'Unassigned',
                    'ShipmentID': item.shipmentId,
                    'ReceivedDate': new Date(item.createdAt).toLocaleString(),
                }
            });
            exportToCsv('full_inventory_report.csv', dataToExport);
            addToast('Inventory report generated.', 'success');
        } catch (e) {
            addToast('Failed to generate inventory report.', 'error');
            console.error(e);
        } finally {
            setLoadingReport(null);
        }
    }, [getAllInventoryItems, productCatalog, addToast]);

    const handleGenerateCatalogReport = useCallback(async () => {
        setLoadingReport('catalog');
        try {
            if (productCatalog.length === 0) {
                addToast('No product catalog data to export.', 'info');
                setLoadingReport(null);
                return;
            }
             const dataToExport = productCatalog.map(p => ({
                'UPC': p.upc,
                'Product Name': p.product,
                'Brand': p.brand,
                'Color': p.color,
                'Size': p.size,
                'Supplier Code': p.supplierCode,
                'SKU': p.sku,
                'Unit Price': p.price,
                'Units Per Box': p.unitsPerBox,
                'Low Stock Threshold': p.lowStockThreshold,
                'Image URL': p.imageUrl
            }));
            exportToCsv('product_catalog.csv', dataToExport);
            addToast('Product catalog report generated.', 'success');
        } catch (e) {
            addToast('Failed to generate catalog report.', 'error');
            console.error(e);
        } finally {
            setLoadingReport(null);
        }
    }, [productCatalog, addToast]);

    const handleGenerateActivityReport = useCallback(async () => {
        if (!startDate || !endDate) {
            addToast('Please select a valid date range.', 'error');
            return;
        }
        setLoadingReport('activity');
        try {
            const log = await getActivityLogByDateRange(new Date(startDate), new Date(endDate));
            if (log.length === 0) {
                addToast('No activity found in the selected date range.', 'info');
                setLoadingReport(null);
                return;
            }
            const dataToExport = log.map(entry => ({
                'Timestamp': new Date(entry.timestamp).toLocaleString(),
                'Type': entry.type,
                'Product Name': entry.productName,
                'UPC': entry.upc || 'N/A',
                'Quantity Change': entry.quantityChange,
                'User': entry.user.name,
                'Description': entry.description,
            }));
            exportToCsv(`activity_log_${startDate}_to_${endDate}.csv`, dataToExport);
            addToast('Activity log report generated.', 'success');
        } catch (e) {
            addToast('Failed to generate activity report.', 'error');
            console.error(e);
        } finally {
            setLoadingReport(null);
        }
    }, [getActivityLogByDateRange, startDate, endDate, addToast]);


    return (
        <div className="w-full h-full p-4 sm:p-6 lg:p-8 bg-gray-50 dark:bg-gray-900 overflow-y-auto">
            <header className="mb-8">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Reports</h2>
                <p className="text-gray-500 dark:text-gray-400 mt-1">Generate and download CSV reports of your inventory data.</p>
            </header>
            
            <div className="space-y-6">
                <ReportCard
                    title="Full Inventory Report"
                    description="A detailed snapshot of every item currently in your inventory, including location and quantity."
                    onGenerate={handleGenerateInventoryReport}
                    isLoading={loadingReport === 'inventory'}
                />
                 <ReportCard
                    title="Product Catalog Report"
                    description="An export of all master product definitions in your catalog."
                    onGenerate={handleGenerateCatalogReport}
                    isLoading={loadingReport === 'catalog'}
                />
                <ReportCard
                    title="Activity Log Report"
                    description="A log of all entries, exits, and adjustments within a specific date range."
                    onGenerate={handleGenerateActivityReport}
                    isLoading={loadingReport === 'activity'}
                    requiresDate={true}
                    startDate={startDate}
                    endDate={endDate}
                    onStartDateChange={(e) => setStartDate(e.target.value)}
                    onEndDateChange={(e) => setEndDate(e.target.value)}
                />
            </div>
        </div>
    );
};

export default ReportsView;
