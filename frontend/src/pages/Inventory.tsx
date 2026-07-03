import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  X, 
  Package, 
  MapPin, 
  AlertCircle,
  Loader
} from "lucide-react";

interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  description: string;
  quantity: number;
  price: number;
  location: string;
}

export const Inventory: React.FC = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ [key: string]: string }>({});

  // Modal States
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  
  // Form Fields
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [quantity, setQuantity] = useState(0);
  const [price, setPrice] = useState(0);
  const [location, setLocation] = useState("");

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/inventory${search ? `?search=${encodeURIComponent(search)}` : ""}`);
      setItems(res.data.data);
    } catch (err) {
      console.error("Error loading inventory:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchItems();
    }, 300); // Debounce search request

    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  const openAddModal = () => {
    setEditingItem(null);
    setSku("");
    setName("");
    setDescription("");
    setQuantity(0);
    setPrice(0);
    setLocation("");
    setError(null);
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEditModal = (item: InventoryItem) => {
    setEditingItem(item);
    setSku(item.sku);
    setName(item.name);
    setDescription(item.description);
    setQuantity(item.quantity);
    setPrice(item.price);
    setLocation(item.location);
    setError(null);
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});

    const payload = {
      sku,
      name,
      description,
      quantity: Number(quantity),
      price: Number(price),
      location,
    };

    try {
      if (editingItem) {
        await api.put(`/inventory/${editingItem.id}`, payload);
      } else {
        await api.post("/inventory", payload);
      }
      setModalOpen(false);
      fetchItems();
    } catch (err: any) {
      if (err.response?.status === 400 && err.response.data?.errors) {
        // Validation schema failures
        const rawErrors = err.response.data.errors;
        if (Array.isArray(rawErrors)) {
          const formatted: { [key: string]: string } = {};
          rawErrors.forEach((fe: any) => {
            formatted[fe.field] = fe.message;
          });
          setFieldErrors(formatted);
        } else {
          setError(err.response.data.message || "Invalid fields supplied.");
        }
      } else {
        setError(err.response?.data?.message || "An error occurred while saving the inventory item.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, itemName: string) => {
    if (!window.confirm(`Are you sure you want to delete '${itemName}'? This action will generate a critical security audit event.`)) {
      return;
    }

    try {
      await api.delete(`/inventory/${id}`);
      fetchItems();
    } catch (err: any) {
      alert(err.response?.data?.message || "Failed to delete item.");
    }
  };

  const canModify = user?.role === "Admin" || user?.role === "Manager";
  const canDelete = user?.role === "Admin";

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top action block */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white md:text-3xl">Warehouse Inventory</h1>
          <p className="text-sm text-slateDark-400 mt-1">Review, log, and maintain inventory stock components.</p>
        </div>
        
        {canModify && (
          <button
            onClick={openAddModal}
            className="flex items-center justify-center py-2.5 px-4 border border-transparent rounded-lg text-sm font-semibold text-slateDark-950 bg-brand-500 hover:bg-brand-400 transition-all duration-150 shadow-md shadow-brand-500/10 shrink-0"
          >
            <Plus className="h-4.5 w-4.5 mr-2" />
            Add New Item
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex bg-slateDark-900 border border-slateDark-800 rounded-xl p-4 shadow-md">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slateDark-500" />
          </div>
          <input
            type="text"
            placeholder="Search by SKU, Name, Description, or Location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-slateDark-800 rounded-lg bg-slateDark-950/80 text-white placeholder-slateDark-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all duration-150 text-sm"
          />
        </div>
      </div>

      {/* Main Inventory Table */}
      <div className="bg-slateDark-900 border border-slateDark-800 rounded-xl shadow-lg overflow-hidden">
        {loading && items.length === 0 ? (
          <div className="flex h-64 items-center justify-center">
            <Loader className="h-8 w-8 text-brand-500 animate-spin mr-3" />
            <span className="text-slateDark-400 text-sm">Querying database...</span>
          </div>
        ) : items.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slateDark-950/60 border-b border-slateDark-800">
                  <th className="py-3.5 px-6 text-xs font-semibold text-slateDark-400 uppercase tracking-wider">SKU</th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-slateDark-400 uppercase tracking-wider">Name</th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-slateDark-400 uppercase tracking-wider">Quantity</th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-slateDark-400 uppercase tracking-wider">Price (USD)</th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-slateDark-400 uppercase tracking-wider">Location</th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-slateDark-400 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slateDark-800">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slateDark-850/30 transition-all duration-100">
                    <td className="py-4 px-6 text-sm font-semibold text-brand-400 font-mono select-all">
                      {item.sku}
                    </td>
                    <td className="py-4 px-6">
                      <div>
                        <p className="text-sm font-medium text-white">{item.name}</p>
                        <p className="text-xs text-slateDark-400 mt-0.5 line-clamp-1">{item.description}</p>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                        item.quantity < 10 
                          ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" 
                          : "bg-slateDark-850 text-slateDark-200"
                      }`}>
                        {item.quantity} units
                      </span>
                    </td>
                    <td className="py-4 px-6 text-sm font-medium text-slateDark-200">
                      ${item.price.toFixed(2)}
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center text-xs text-slateDark-300">
                        <MapPin className="h-3.5 w-3.5 text-slateDark-400 mr-1.5 shrink-0" />
                        <span>{item.location}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                      {canModify ? (
                        <button
                          onClick={() => openEditModal(item)}
                          className="p-1.5 rounded bg-slateDark-800 text-slateDark-300 hover:text-white hover:bg-slateDark-750 transition-all duration-150 inline-flex items-center"
                          title="Edit Item"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                      ) : (
                        <span className="text-xs text-slateDark-500 italic">Read-only</span>
                      )}
                      
                      {canDelete && (
                        <button
                          onClick={() => handleDelete(item.id, item.name)}
                          className="p-1.5 rounded bg-red-950/20 text-red-400 border border-red-500/10 hover:bg-red-950/40 hover:text-red-300 transition-all duration-150 inline-flex items-center"
                          title="Delete Item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <Package className="h-12 w-12 text-slateDark-600 mb-4" />
            <h3 className="text-sm font-bold text-white">No items found</h3>
            <p className="text-xs text-slateDark-400 mt-1">Try refining your search terms or add a new record.</p>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-slateDark-950/80 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
          
          <div className="relative bg-slateDark-900 border border-slateDark-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl animate-in scale-in duration-200 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slateDark-800 mb-6">
              <h2 className="text-lg font-bold text-white flex items-center">
                <Package className="h-5 w-5 text-brand-500 mr-2" />
                {editingItem ? `Edit SKU: ${editingItem.sku}` : "Add New Stock SKU"}
              </h2>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded text-slateDark-400 hover:text-white hover:bg-slateDark-800">
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mb-6 flex items-start p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-sm">
                <AlertCircle className="h-5 w-5 mr-2 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* SKU */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slateDark-400 uppercase tracking-wider mb-1.5">
                    SKU Identifier (Uppercase, Numbers, Hyphens)
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!!editingItem} // SKU immutable on edit
                    placeholder="e.g. LAP-DELL-XPS15"
                    value={sku}
                    onChange={(e) => setSku(e.target.value.toUpperCase())}
                    className="block w-full px-3 py-2 border border-slateDark-800 rounded-lg bg-slateDark-950/80 text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 text-sm disabled:opacity-50 font-mono"
                  />
                  {fieldErrors.sku && <p className="text-xs text-red-400 mt-1">{fieldErrors.sku}</p>}
                </div>

                {/* Name */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slateDark-400 uppercase tracking-wider mb-1.5">
                    Product Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dell Latitude 5420 Laptop"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="block w-full px-3 py-2 border border-slateDark-800 rounded-lg bg-slateDark-950/80 text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 text-sm"
                  />
                  {fieldErrors.name && <p className="text-xs text-red-400 mt-1">{fieldErrors.name}</p>}
                </div>

                {/* Description */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slateDark-400 uppercase tracking-wider mb-1.5">
                    Description Details
                  </label>
                  <textarea
                    placeholder="Provide technical descriptors or condition specifics..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                    className="block w-full px-3 py-2 border border-slateDark-800 rounded-lg bg-slateDark-950/80 text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 text-sm"
                  />
                  {fieldErrors.description && <p className="text-xs text-red-400 mt-1">{fieldErrors.description}</p>}
                </div>

                {/* Quantity */}
                <div>
                  <label className="block text-xs font-semibold text-slateDark-400 uppercase tracking-wider mb-1.5">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="block w-full px-3 py-2 border border-slateDark-800 rounded-lg bg-slateDark-950/80 text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 text-sm"
                  />
                  {fieldErrors.quantity && <p className="text-xs text-red-400 mt-1">{fieldErrors.quantity}</p>}
                </div>

                {/* Price */}
                <div>
                  <label className="block text-xs font-semibold text-slateDark-400 uppercase tracking-wider mb-1.5">
                    Unit Price (USD)
                  </label>
                  <input
                    type="number"
                    required
                    min={0.01}
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="block w-full px-3 py-2 border border-slateDark-800 rounded-lg bg-slateDark-950/80 text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 text-sm"
                  />
                  {fieldErrors.price && <p className="text-xs text-red-400 mt-1">{fieldErrors.price}</p>}
                </div>

                {/* Location */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slateDark-400 uppercase tracking-wider mb-1.5">
                    Warehouse Storage Location
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Aisle 4, Shelf C"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="block w-full px-3 py-2 border border-slateDark-800 rounded-lg bg-slateDark-950/80 text-white focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 text-sm"
                  />
                  {fieldErrors.location && <p className="text-xs text-red-400 mt-1">{fieldErrors.location}</p>}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end space-x-3 pt-6 border-t border-slateDark-800 mt-6">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-slateDark-450 hover:text-white hover:bg-slateDark-800 rounded-lg border border-slateDark-800 transition-all duration-150"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center px-4 py-2 rounded-lg text-sm font-semibold text-slateDark-950 bg-brand-500 hover:bg-brand-400 active:bg-brand-600 transition-all duration-150 shadow-md shadow-brand-500/10 disabled:opacity-50"
                >
                  {submitting && <Loader className="animate-spin -ml-1 mr-2 h-4 w-4" />}
                  {editingItem ? "Save Changes" : "Log Stock Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
