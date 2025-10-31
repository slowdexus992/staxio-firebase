import React, { useState, useEffect } from 'react';

interface AddShelfModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddShelf: (shelf: { id: string, levels: number }) => void;
  existingShelfIds: string[];
}

export const AddShelfModal: React.FC<AddShelfModalProps> = ({ isOpen, onClose, onAddShelf, existingShelfIds }) => {
  const [shelfId, setShelfId] = useState('');
  const [levels, setLevels] = useState(2);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setShelfId('');
      setLevels(2);
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!shelfId.trim()) {
      setError('Shelf ID cannot be empty.');
      return;
    }
    
    if (existingShelfIds.includes(shelfId.trim().toUpperCase())) {
      setError('This Shelf ID already exists in this aisle.');
      return;
    }

    if (levels < 1) {
      setError('Levels must be at least 1.');
      return;
    }

    onAddShelf({ id: shelfId.trim().toUpperCase(), levels });
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6 sm:p-8 transform transition-all"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Add New Shelf</h2>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label htmlFor="shelfId" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Shelf ID</label>
              <input
                id="shelfId"
                type="text"
                value={shelfId}
                onChange={e => setShelfId(e.target.value)}
                className="w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 border-2 border-transparent rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="e.g., A15"
                autoFocus
              />
            </div>
            <div>
              <label htmlFor="levels" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Number of Levels</label>
              <input
                id="levels"
                type="number"
                value={levels}
                onChange={e => setLevels(Number(e.target.value))}
                min="1"
                className="w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 border-2 border-transparent rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>
          
          {error && <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>}
          
          <div className="mt-8 flex justify-end space-x-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 font-semibold text-gray-700 dark:text-gray-200 bg-transparent rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-400 active:scale-95 transition-transform"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-opacity-75 active:scale-95 transition-transform"
            >
              Add Shelf
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};