import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Plus, Trash2, Settings, Download, RefreshCcw, 
  FileText, Save, Users, History, Search, PenTool, CheckCircle, Upload, LogOut, Lock, KeyRound, FileJson
} from 'lucide-react';
import { pdf } from '@react-pdf/renderer';
import { InvoiceData, InvoiceSettings, LineItem, SavedInvoice, ClientInfo } from './types';
import { DEFAULT_SETTINGS, DEFAULT_CLIENT } from './constants';
import { InvoicePDF } from './components/PDFInvoice';

// --- SECURITY CONFIGURATION ---
const USERNAME = "Joss";
// Default password "admin" hash. Used only if no custom password is set in localStorage.
const DEFAULT_PASSWORD_HASH = "8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918"; 

async function sha256(message: string) {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Expose helper for the user to generate their own password hash
(window as any).generarHash = async (pass: string) => {
  const hash = await sha256(pass);
  console.log(`%cTu hash para "${pass}" es:\n%c${hash}`, 'color: blue; font-size: 14px', 'color: green; font-weight: bold; font-size: 16px');
  return hash;
};

type View = 'editor' | 'history' | 'clients';

// Toast Component
const Toast = ({ message, onClose }: { message: string, onClose: () => void }) => (
  <div className="fixed bottom-4 right-4 bg-gray-900 text-white px-6 py-3 rounded-lg shadow-xl flex items-center gap-3 animate-fade-in z-[60]">
    <CheckCircle size={20} className="text-emerald-400" />
    <span className="text-base font-medium">{message}</span>
  </div>
);

const App: React.FC = () => {
  // --- AUTH STATE ---
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // --- APP STATE ---
  const [currentView, setCurrentView] = useState<View>('editor');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  // Settings
  const [settings, setSettings] = useState<InvoiceSettings>(() => {
    const saved = localStorage.getItem('invoice_settings');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

  // Password Change State
  const [currentPassInput, setCurrentPassInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [passChangeError, setPassChangeError] = useState('');

  // Data
  const [invoiceData, setInvoiceData] = useState<InvoiceData>(() => {
    const saved = localStorage.getItem('current_draft');
    return saved ? JSON.parse(saved) : {
      number: `2025-${String(Math.floor(Math.random() * 1000)).padStart(4, '0')}`,
      date: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }),
      client: DEFAULT_CLIENT,
      items: [{ id: '1', concept: 'Servicios de formación', detail: 'Pago final 50% por servicios de formación y producción.', amount: 0 }]
    };
  });

  const [savedInvoices, setSavedInvoices] = useState<SavedInvoice[]>(() => {
    const saved = localStorage.getItem('invoice_history');
    return saved ? JSON.parse(saved) : [];
  });

  const [savedClients, setSavedClients] = useState<ClientInfo[]>(() => {
    const saved = localStorage.getItem('invoice_clients');
    return saved ? JSON.parse(saved) : [];
  });

  // File Input Ref for Import
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Search State
  const [searchQuery, setSearchQuery] = useState('');

  // PDF State
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  // --- EFFECTS ---

  // Check Session
  useEffect(() => {
    const session = sessionStorage.getItem('auth_session');
    if (session === 'valid') {
      setIsAuthenticated(true);
    }
  }, []);

  // Persistence
  useEffect(() => {
    if (isAuthenticated) {
      localStorage.setItem('invoice_settings', JSON.stringify(settings));
    }
  }, [settings, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      localStorage.setItem('current_draft', JSON.stringify(invoiceData));
    }
  }, [invoiceData, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      localStorage.setItem('invoice_history', JSON.stringify(savedInvoices));
    }
  }, [savedInvoices, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      localStorage.setItem('invoice_clients', JSON.stringify(savedClients));
    }
  }, [savedClients, isAuthenticated]);

  // PDF Generation
  useEffect(() => {
    if (!isAuthenticated) return;
    
    const generatePdf = async () => {
      try {
        const blob = await pdf(<InvoicePDF data={invoiceData} settings={settings} />).toBlob();
        const url = URL.createObjectURL(blob);
        setPdfUrl(prev => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      } catch (e) {
        console.error("Error generating PDF:", e);
      }
    };
    const timeoutId = setTimeout(generatePdf, 600);
    return () => clearTimeout(timeoutId);
  }, [invoiceData, settings, isAuthenticated]);

  // Clear Toast
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const showToast = (msg: string) => setToastMessage(msg);

  // --- LOGIC ---

  const getStoredHash = () => {
    return localStorage.getItem('invoice_auth_hash') || DEFAULT_PASSWORD_HASH;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError('');

    // Simulate a tiny network delay for better UX
    await new Promise(r => setTimeout(r, 500));

    const inputHash = await sha256(loginPass);
    const storedHash = getStoredHash();

    if (loginUser === USERNAME && inputHash === storedHash) {
      sessionStorage.setItem('auth_session', 'valid');
      setIsAuthenticated(true);
    } else {
      setLoginError('Credenciales incorrectas');
    }
    setIsLoggingIn(false);
  };

  const handleLogout = () => {
    sessionStorage.removeItem('auth_session');
    setIsAuthenticated(false);
    setLoginPass('');
    setLoginError('');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassChangeError('');
    
    const currentHash = await sha256(currentPassInput);
    const storedHash = getStoredHash();

    if (currentHash !== storedHash) {
      setPassChangeError('La contraseña actual es incorrecta.');
      return;
    }

    if (newPassInput.length < 4) {
      setPassChangeError('La nueva contraseña es muy corta.');
      return;
    }

    const newHash = await sha256(newPassInput);
    localStorage.setItem('invoice_auth_hash', newHash);
    
    showToast('Contraseña actualizada correctamente');
    setIsPasswordModalOpen(false);
    setCurrentPassInput('');
    setNewPassInput('');
  };

  // --- DATA EXPORT / IMPORT ---

  const handleExportData = () => {
    const data = {
      settings: localStorage.getItem('invoice_settings'),
      history: localStorage.getItem('invoice_history'),
      clients: localStorage.getItem('invoice_clients'),
      draft: localStorage.getItem('current_draft'),
      auth_hash: localStorage.getItem('invoice_auth_hash'),
      exportDate: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `FacturaGen_Backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Copia de seguridad descargada');
  };

  const handleImportData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const data = JSON.parse(content);

        if (!data.exportDate) {
          throw new Error("Archivo no válido");
        }

        if (window.confirm('¿Estás seguro? Esto sobrescribirá TODOS los datos actuales, historial y contraseñas con los del archivo.')) {
          if (data.settings) localStorage.setItem('invoice_settings', data.settings);
          if (data.history) localStorage.setItem('invoice_history', data.history);
          if (data.clients) localStorage.setItem('invoice_clients', data.clients);
          if (data.draft) localStorage.setItem('current_draft', data.draft);
          if (data.auth_hash) localStorage.setItem('invoice_auth_hash', data.auth_hash);
          
          window.location.reload();
        }
      } catch (err) {
        alert('Error al importar el archivo: Formato incorrecto.');
        console.error(err);
      }
    };
    reader.readAsText(file);
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // --- CALCULATIONS ---

  const calculateTotal = (data: InvoiceData) => {
    const subtotal = data.items.reduce((acc, item) => acc + item.amount, 0);
    const iva = subtotal * (settings.ivaRate / 100);
    const irpf = subtotal * (settings.irpfRate / 100);
    return subtotal + iva - irpf;
  };

  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(val);

  // Data Manipulation
  const updateClient = (field: keyof typeof invoiceData.client, value: string) => {
    setInvoiceData(prev => ({
      ...prev,
      client: { ...prev.client, [field]: value }
    }));
  };

  const addItem = () => {
    setInvoiceData(prev => ({
      ...prev,
      items: [...prev.items, { id: crypto.randomUUID(), concept: '', detail: '', amount: 0 }]
    }));
  };

  const updateItem = (id: string, field: keyof LineItem, value: string | number) => {
    setInvoiceData(prev => ({
      ...prev,
      items: prev.items.map(item => item.id === id ? { ...item, [field]: value } : item)
    }));
  };

  const removeItem = (id: string) => {
    if (invoiceData.items.length === 1) return;
    setInvoiceData(prev => ({ ...prev, items: prev.items.filter(item => item.id !== id) }));
  };

  // Actions
  const saveToHistory = () => {
    const newInvoice: SavedInvoice = {
      ...invoiceData,
      savedAt: Date.now(),
      total: calculateTotal(invoiceData)
    };
    
    // Check if exists by number
    const existsIndex = savedInvoices.findIndex(inv => inv.number === newInvoice.number);
    let newHistory = [...savedInvoices];
    
    if (existsIndex >= 0) {
      if (!window.confirm(`La factura ${newInvoice.number} ya existe. ¿Sobrescribir?`)) return;
      newHistory[existsIndex] = newInvoice;
    } else {
      newHistory.unshift(newInvoice);
    }
    
    setSavedInvoices(newHistory);
    showToast('Factura guardada en historial');
  };

  const loadInvoice = (inv: SavedInvoice) => {
    // Strip extra fields when loading back to draft
    const { savedAt, total, ...data } = inv;
    setInvoiceData(data);
    setCurrentView('editor');
    showToast(`Factura ${data.number} cargada`);
  };

  const deleteInvoice = (number: string) => {
    if (window.confirm('¿Seguro que quieres eliminar esta factura?')) {
      setSavedInvoices(prev => prev.filter(inv => inv.number !== number));
      showToast('Factura eliminada');
    }
  };

  const saveCurrentClient = () => {
    if (!invoiceData.client.name) return;
    const client = { ...invoiceData.client, id: invoiceData.client.nif || crypto.randomUUID() };
    
    const existsIndex = savedClients.findIndex(c => c.nif === client.nif && c.nif !== '');
    let newClients = [...savedClients];

    if (existsIndex >= 0) {
      if (window.confirm('Este cliente ya existe. ¿Actualizar datos?')) {
        newClients[existsIndex] = client;
      } else return;
    } else {
      newClients.push(client);
    }
    setSavedClients(newClients);
    showToast('Cliente guardado');
  };

  const loadClient = (client: ClientInfo) => {
    setInvoiceData(prev => ({
      ...prev,
      client: { ...client }
    }));
    setIsClientModalOpen(false);
    showToast('Cliente cargado');
  };

  const createNewInvoice = () => {
    if (window.confirm('¿Empezar nueva factura? Se borrarán los datos actuales no guardados.')) {
      setInvoiceData({
        number: `2025-${String(Math.floor(Math.random() * 1000)).padStart(4, '0')}`,
        date: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }),
        client: { name: '', addressLine1: '', addressLine2: '', nif: '' },
        items: [{ id: crypto.randomUUID(), concept: '', detail: '', amount: 0 }]
      });
      showToast('Nueva factura creada');
    }
  };

  // --- LOGIN SCREEN ---
  if (!isAuthenticated) {
    return (
      <div className="h-screen w-full bg-gray-900 flex items-center justify-center font-outfit p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
          <div className="p-8 pb-6 text-center">
            <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-indigo-500/30">
              <Lock className="text-white" size={32} />
            </div>
            <h1 className="text-2xl font-bold text-gray-800">FacturaGen Pro</h1>
            <p className="text-gray-400 text-sm mt-2">Acceso restringido</p>
          </div>
          
          <form onSubmit={handleLogin} className="p-8 pt-0 space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Usuario</label>
              <input 
                type="text" 
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                className="w-full border-gray-200 rounded-lg p-3 bg-gray-50 text-gray-900 placeholder:text-gray-400 focus:bg-white transition-colors outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Usuario"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Contraseña</label>
              <input 
                type="password" 
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                className="w-full border-gray-200 rounded-lg p-3 bg-gray-50 text-gray-900 placeholder:text-gray-400 focus:bg-white transition-colors outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="••••••"
              />
            </div>
            
            {loginError && (
              <div className="text-rose-500 text-sm text-center font-medium bg-rose-50 p-2 rounded">
                {loginError}
              </div>
            )}

            <button 
              type="submit" 
              disabled={isLoggingIn}
              className="w-full bg-gray-900 hover:bg-black text-white font-bold py-3 rounded-xl shadow-lg transition-transform active:scale-[0.98] disabled:opacity-70 disabled:cursor-wait"
            >
              {isLoggingIn ? 'Verificando...' : 'Entrar'}
            </button>
          </form>
          <div className="bg-gray-50 p-4 text-center border-t border-gray-100">
             <p className="text-[10px] text-gray-400">Sistema seguro mediante SHA-256</p>
          </div>
        </div>
      </div>
    );
  }

  // UI Components
  const Sidebar = () => (
    <div className="w-20 bg-gray-900 flex flex-col items-center py-6 text-gray-400 shrink-0 z-20">
      <div className="mb-8 p-3 bg-indigo-600 rounded-xl text-white shadow-lg shadow-indigo-900/20">
        <FileText size={28} />
      </div>
      <nav className="flex flex-col gap-6 w-full px-2">
        <button 
          onClick={() => setCurrentView('editor')}
          className={`p-3 mx-auto rounded-xl transition-all w-full flex justify-center ${currentView === 'editor' ? 'bg-gray-800 text-white shadow-lg' : 'hover:bg-gray-800 hover:text-gray-200'}`}
          title="Editor"
        >
          <PenTool size={22} />
        </button>
        <button 
          onClick={() => setCurrentView('history')}
          className={`p-3 mx-auto rounded-xl transition-all w-full flex justify-center ${currentView === 'history' ? 'bg-gray-800 text-white shadow-lg' : 'hover:bg-gray-800 hover:text-gray-200'}`}
          title="Historial"
        >
          <History size={22} />
        </button>
        <button 
          onClick={() => setCurrentView('clients')}
          className={`p-3 mx-auto rounded-xl transition-all w-full flex justify-center ${currentView === 'clients' ? 'bg-gray-800 text-white shadow-lg' : 'hover:bg-gray-800 hover:text-gray-200'}`}
          title="Clientes"
        >
          <Users size={22} />
        </button>
      </nav>
      <div className="mt-auto flex flex-col gap-4 w-full px-2">
        <button 
          onClick={() => setIsSettingsOpen(true)}
          className="p-3 mx-auto hover:text-white transition-colors rounded-xl hover:bg-gray-800 w-full flex justify-center"
          title="Ajustes"
        >
          <Settings size={22} />
        </button>
        <button 
          onClick={handleLogout}
          className="p-3 mx-auto text-rose-400 hover:text-rose-200 hover:bg-rose-900/30 transition-colors rounded-xl w-full flex justify-center"
          title="Cerrar Sesión"
        >
          <LogOut size={22} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="h-screen flex overflow-hidden font-outfit bg-gray-50 text-gray-800">
      <Sidebar />
      
      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage(null)} />}

      <main className="flex-1 flex overflow-hidden">
        {/* VIEW: EDITOR */}
        {currentView === 'editor' && (
          <>
            <div className="w-full md:w-1/2 bg-white flex flex-col border-r border-gray-200 shadow-xl z-10 relative">
              <div className="flex-1 overflow-y-auto custom-scrollbar">
                <div className="max-w-2xl mx-auto p-6 md:p-8 pb-32">
                  
                  {/* Top Header Controls */}
                  <div className="flex justify-between items-center mb-8 sticky top-0 bg-white/95 backdrop-blur z-20 py-2 border-b border-gray-50">
                    <h1 className="text-3xl font-light text-gray-800 tracking-tight">Editor <span className="font-bold text-indigo-600">Factura</span></h1>
                    <div className="flex gap-2">
                       <button onClick={createNewInvoice} className="text-xs bg-white border border-gray-200 hover:border-gray-300 text-gray-600 px-3 py-2 rounded-lg font-medium transition-colors shadow-sm">
                         Nueva
                       </button>
                       <button onClick={saveToHistory} className="text-xs bg-gray-900 hover:bg-black text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors shadow-md">
                         <Save size={14} /> Guardar
                       </button>
                    </div>
                  </div>

                  {/* Factura Data Grid */}
                  <div className="grid grid-cols-2 gap-6 mb-8">
                    <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Nº Factura</label>
                      <input 
                        type="text" 
                        value={invoiceData.number}
                        onChange={(e) => setInvoiceData({...invoiceData, number: e.target.value})}
                        className="w-full bg-transparent border-none p-0 text-xl font-medium text-gray-800 focus:ring-0 placeholder:text-gray-300"
                      />
                    </div>
                    <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Fecha</label>
                      <input 
                        type="text" 
                        value={invoiceData.date}
                        onChange={(e) => setInvoiceData({...invoiceData, date: e.target.value})}
                        className="w-full bg-transparent border-none p-0 text-xl font-medium text-gray-800 focus:ring-0 placeholder:text-gray-300"
                      />
                    </div>
                  </div>

                  {/* Client Section */}
                  <div className="mb-10">
                    <div className="flex justify-between items-end mb-4 border-b border-gray-100 pb-2">
                      <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                        <Users size={16} /> Datos del Cliente
                      </h2>
                      <div className="flex gap-3">
                        <button onClick={saveCurrentClient} className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors">GUARDAR CLIENTE</button>
                        <span className="text-gray-200">|</span>
                        <button onClick={() => setIsClientModalOpen(true)} className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors">CARGAR CLIENTE</button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      <input 
                        placeholder="Razón Social / Nombre Completo"
                        value={invoiceData.client.name}
                        onChange={(e) => updateClient('name', e.target.value)}
                        className="block w-full border-gray-200 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 p-3 text-base font-medium bg-white shadow-sm"
                      />
                      <div className="grid grid-cols-2 gap-4">
                        <input 
                          placeholder="NIF / CIF"
                          value={invoiceData.client.nif}
                          onChange={(e) => updateClient('nif', e.target.value)}
                          className="block w-full border-gray-200 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 p-3 text-sm bg-white shadow-sm"
                        />
                         <input 
                          placeholder="Ciudad / CP"
                          value={invoiceData.client.addressLine2}
                          onChange={(e) => updateClient('addressLine2', e.target.value)}
                          className="block w-full border-gray-200 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 p-3 text-sm bg-white shadow-sm"
                        />
                      </div>
                      <input 
                        placeholder="Dirección Completa"
                        value={invoiceData.client.addressLine1}
                        onChange={(e) => updateClient('addressLine1', e.target.value)}
                        className="block w-full border-gray-200 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 p-3 text-sm bg-white shadow-sm"
                      />
                    </div>
                  </div>

                  {/* Items Section */}
                  <div className="mb-10">
                    <div className="flex justify-between items-center mb-4 border-b border-gray-100 pb-2">
                       <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest">Servicios / Conceptos</h2>
                    </div>
                    <div className="space-y-6">
                      {invoiceData.items.map((item) => (
                        <div key={item.id} className="relative bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-lg transition-shadow group ring-1 ring-transparent hover:ring-indigo-100">
                          <div className="flex flex-col gap-4">
                            
                            {/* Top Row: Concept and Price */}
                            <div className="flex justify-between items-start gap-4">
                                <div className="flex-1">
                                    <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Concepto</label>
                                    <input 
                                        placeholder="Ej. Diseño Web"
                                        value={item.concept}
                                        onChange={(e) => updateItem(item.id, 'concept', e.target.value)}
                                        className="w-full text-lg font-bold text-gray-800 border-0 border-b border-gray-100 focus:border-indigo-500 focus:ring-0 px-0 py-1 bg-transparent placeholder:font-normal placeholder:text-gray-300 transition-colors"
                                    />
                                </div>
                                <div className="flex flex-col items-end">
                                    <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block text-right">Precio</label>
                                    <div className="flex items-center gap-1">
                                        <input 
                                        type="number"
                                        placeholder="0"
                                        value={item.amount || ''}
                                        onChange={(e) => updateItem(item.id, 'amount', parseFloat(e.target.value) || 0)}
                                        className="w-32 text-right text-2xl font-bold text-gray-900 border-0 border-b-2 border-indigo-100 focus:border-indigo-600 focus:ring-0 px-0 py-1 bg-transparent placeholder:text-gray-200"
                                        />
                                        <span className="text-xl text-gray-400 font-light">€</span>
                                    </div>
                                </div>
                            </div>

                            {/* Detail Textarea */}
                            <div>
                                <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Descripción Detallada</label>
                                <textarea 
                                placeholder="Describe el servicio aquí..."
                                rows={3}
                                value={item.detail}
                                onChange={(e) => updateItem(item.id, 'detail', e.target.value)}
                                className="w-full text-sm text-gray-600 border border-gray-100 rounded-lg p-3 focus:ring-indigo-500 focus:border-indigo-500 resize-none bg-gray-50/50 min-h-[80px]"
                                />
                            </div>
                          </div>

                          <button 
                            onClick={() => removeItem(item.id)}
                            className="absolute -right-3 -top-3 bg-white text-gray-400 hover:text-red-500 shadow-md border border-gray-100 rounded-full p-2 opacity-0 group-hover:opacity-100 transition-all transform hover:scale-110 z-10"
                            title="Eliminar concepto"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <button 
                      onClick={addItem}
                      className="mt-6 w-full py-4 border-2 border-dashed border-gray-200 rounded-xl text-gray-400 hover:border-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 flex items-center justify-center gap-2 transition-all font-medium text-sm group"
                    >
                      <Plus size={18} className="group-hover:scale-110 transition-transform" /> AÑADIR NUEVO CONCEPTO
                    </button>
                  </div>

                  {/* Summary Card */}
                  <div className="bg-gray-900 text-white p-8 rounded-2xl shadow-xl mb-6">
                    <div className="space-y-4 text-sm text-gray-400 mb-6">
                      <div className="flex justify-between border-b border-gray-800 pb-2">
                        <span>Base Imponible</span>
                        <span className="font-mono text-white">{formatCurrency(invoiceData.items.reduce((a, b) => a + b.amount, 0))}</span>
                      </div>
                      <div className="flex justify-between border-b border-gray-800 pb-2">
                        <span>IVA ({settings.ivaRate}%)</span>
                        <span className="font-mono text-emerald-400">+ {formatCurrency(invoiceData.items.reduce((a, b) => a + b.amount, 0) * settings.ivaRate / 100)}</span>
                      </div>
                      <div className="flex justify-between border-b border-gray-800 pb-2">
                        <span>IRPF ({settings.irpfRate}%)</span>
                        <span className="font-mono text-rose-400">- {formatCurrency(invoiceData.items.reduce((a, b) => a + b.amount, 0) * settings.irpfRate / 100)}</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-end">
                      <span className="text-sm font-bold uppercase tracking-widest text-gray-500">Total a Percibir</span>
                      <span className="text-4xl font-bold tracking-tight text-white">{formatCurrency(calculateTotal(invoiceData))}</span>
                    </div>
                  </div>

                </div>
              </div>

              {/* Fixed Bottom Action Bar */}
              <div className="absolute bottom-0 left-0 w-full p-4 bg-white border-t border-gray-200 z-30">
                 {pdfUrl ? (
                      <a
                        href={pdfUrl}
                        download={`Factura_${invoiceData.number}.pdf`}
                        className="w-full block text-center bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-200 transition-all transform active:scale-[0.98] flex items-center justify-center gap-3"
                      >
                        <Download size={24} /> DESCARGAR FACTURA PDF
                      </a>
                    ) : (
                      <button disabled className="w-full block text-center bg-gray-100 text-gray-400 font-bold py-4 rounded-xl shadow-none flex items-center justify-center gap-2 cursor-wait">
                        <RefreshCcw size={20} className="animate-spin" /> Generando...
                      </button>
                    )}
              </div>
            </div>

            {/* PREVIEW PANEL */}
            <div className="hidden md:flex w-1/2 bg-gray-100 flex-col items-center justify-center p-8 relative overflow-hidden">
              <div className="absolute top-6 right-6 text-gray-400 text-xs font-bold uppercase tracking-widest flex items-center gap-2 bg-white/50 px-3 py-1 rounded-full backdrop-blur">
                 <FileText size={14} /> Vista Previa A4
              </div>
              <div className="shadow-2xl border border-gray-300 w-full max-w-[550px] aspect-[1/1.414] rounded-sm overflow-hidden bg-white relative transition-all duration-500 ease-in-out">
                {pdfUrl ? (
                  <iframe src={pdfUrl} className="w-full h-full border-none" title="PDF Preview" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gray-50 gap-4">
                    <RefreshCcw size={40} className="animate-spin text-gray-300" />
                    <span className="text-gray-400 font-medium text-sm">Maquetando documento...</span>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* VIEW: HISTORY */}
        {currentView === 'history' && (
           <div className="w-full bg-gray-50 p-8 overflow-y-auto">
             <div className="max-w-4xl mx-auto">
                <h2 className="text-3xl font-light text-gray-800 mb-8">Historial de <span className="font-bold text-indigo-600">Facturas</span></h2>
                
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                  <div className="p-4 border-b border-gray-100 flex gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input 
                        type="text"
                        placeholder="Buscar por cliente o número..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500"
                      />
                    </div>
                  </div>
                  
                  <div className="divide-y divide-gray-100">
                    {savedInvoices.filter(inv => 
                      inv.number.toLowerCase().includes(searchQuery.toLowerCase()) || 
                      inv.client.name.toLowerCase().includes(searchQuery.toLowerCase())
                    ).length === 0 ? (
                      <div className="p-12 text-center text-gray-400">No hay facturas guardadas.</div>
                    ) : (
                      savedInvoices
                        .filter(inv => 
                          inv.number.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          inv.client.name.toLowerCase().includes(searchQuery.toLowerCase())
                        )
                        .map((inv, idx) => (
                          <div key={idx} className="p-4 hover:bg-gray-50 transition-colors flex items-center justify-between group">
                            <div className="flex-1">
                              <div className="flex items-center gap-3">
                                <span className="font-mono text-sm font-bold text-gray-600 bg-gray-100 px-2 py-1 rounded">{inv.number}</span>
                                <span className="text-gray-900 font-medium">{inv.client.name || 'Sin nombre'}</span>
                              </div>
                              <div className="text-xs text-gray-500 mt-1">
                                {inv.date} · {formatCurrency(inv.total)}
                              </div>
                            </div>
                            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button 
                                onClick={() => loadInvoice(inv)}
                                className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg flex items-center gap-1 text-xs font-bold"
                              >
                                <Upload size={16} /> CARGAR
                              </button>
                              <button 
                                onClick={() => deleteInvoice(inv.number)}
                                className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        ))
                    )}
                  </div>
                </div>
             </div>
           </div>
        )}

        {/* VIEW: CLIENTS */}
        {currentView === 'clients' && (
           <div className="w-full bg-gray-50 p-8 overflow-y-auto">
             <div className="max-w-4xl mx-auto">
                <h2 className="text-3xl font-light text-gray-800 mb-8">Gestión de <span className="font-bold text-indigo-600">Clientes</span></h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {savedClients.map((client, idx) => (
                    <div key={idx} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow relative group">
                      <div className="flex items-start justify-between mb-4">
                        <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
                          <Users size={20} />
                        </div>
                        <button 
                          onClick={() => {
                            if(window.confirm('¿Borrar cliente?')) setSavedClients(prev => prev.filter((_, i) => i !== idx))
                          }}
                          className="text-gray-300 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <h3 className="font-bold text-gray-800 mb-1">{client.name}</h3>
                      <p className="text-sm text-gray-500 mb-4">{client.nif}</p>
                      <div className="text-xs text-gray-400 space-y-1 border-t border-gray-50 pt-3">
                        <p className="truncate">{client.addressLine1}</p>
                        <p className="truncate">{client.addressLine2}</p>
                      </div>
                      <button 
                        onClick={() => {
                          setInvoiceData(prev => ({ ...prev, client: client }));
                          setCurrentView('editor');
                          showToast('Cliente cargado al editor');
                        }}
                        className="mt-4 w-full py-2 bg-gray-50 text-gray-600 text-xs font-bold rounded-lg hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                      >
                        USAR EN FACTURA
                      </button>
                    </div>
                  ))}
                  
                  <button 
                    onClick={() => {
                       setCurrentView('editor');
                       showToast('Rellena los datos en el editor y pulsa "Guardar Cliente"');
                    }}
                    className="border-2 border-dashed border-gray-300 rounded-xl p-6 flex flex-col items-center justify-center text-gray-400 hover:border-indigo-500 hover:text-indigo-500 transition-colors min-h-[200px]"
                  >
                    <Plus size={32} className="mb-2" />
                    <span className="font-medium">Añadir Nuevo desde Editor</span>
                  </button>
                </div>
             </div>
           </div>
        )}
      </main>

      {/* --- MODALS --- */}

      {/* SETTINGS MODAL */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white z-10">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <Settings size={20} className="text-indigo-600"/> Ajustes
              </h2>
              <button onClick={() => setIsSettingsOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="p-6 space-y-6">
              
              {/* Data Management Section (New) */}
              <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100">
                 <h3 className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                   <FileJson size={14} /> Gestión de Datos
                 </h3>
                 <div className="grid grid-cols-2 gap-4">
                    <button 
                      onClick={handleExportData}
                      className="flex items-center justify-center gap-2 bg-white border border-indigo-200 text-indigo-700 px-4 py-3 rounded-lg font-medium hover:bg-indigo-100 transition-colors shadow-sm"
                    >
                      <Download size={16} /> Exportar Copia
                    </button>
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center justify-center gap-2 bg-white border border-indigo-200 text-indigo-700 px-4 py-3 rounded-lg font-medium hover:bg-indigo-100 transition-colors shadow-sm relative"
                    >
                      <Upload size={16} /> Importar Copia
                      <input 
                        type="file" 
                        ref={fileInputRef}
                        accept=".json"
                        onChange={handleImportData}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                    </button>
                 </div>
                 <p className="text-[10px] text-indigo-400 mt-2 text-center">
                   La exportación incluye historial, clientes y configuración (incluida contraseña).
                 </p>
              </div>

              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Datos Fiscales (Emisor)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   <input value={settings.provider.name} onChange={(e) => setSettings({...settings, provider: {...settings.provider, name: e.target.value}})} className="border-gray-200 rounded-lg p-2.5 text-sm w-full border" placeholder="Nombre completo" />
                   <input value={settings.provider.nif} onChange={(e) => setSettings({...settings, provider: {...settings.provider, nif: e.target.value}})} className="border-gray-200 rounded-lg p-2.5 text-sm w-full border" placeholder="NIF" />
                   <input value={settings.provider.addressLine1} onChange={(e) => setSettings({...settings, provider: {...settings.provider, addressLine1: e.target.value}})} className="border-gray-200 rounded-lg p-2.5 text-sm w-full border" placeholder="Dirección 1" />
                   <input value={settings.provider.addressLine2} onChange={(e) => setSettings({...settings, provider: {...settings.provider, addressLine2: e.target.value}})} className="border-gray-200 rounded-lg p-2.5 text-sm w-full border" placeholder="Dirección 2" />
                   <input value={settings.provider.phone} onChange={(e) => setSettings({...settings, provider: {...settings.provider, phone: e.target.value}})} className="border-gray-200 rounded-lg p-2.5 text-sm w-full border" placeholder="Teléfono" />
                   <input value={settings.provider.email} onChange={(e) => setSettings({...settings, provider: {...settings.provider, email: e.target.value}})} className="border-gray-200 rounded-lg p-2.5 text-sm w-full border" placeholder="Email" />
                </div>
                <div className="mt-4">
                   <label className="text-xs font-bold text-gray-500 mb-1 block">IBAN</label>
                   <input value={settings.provider.iban} onChange={(e) => setSettings({...settings, provider: {...settings.provider, iban: e.target.value}})} className="border-gray-200 rounded-lg p-2.5 text-sm w-full border font-mono bg-gray-50" placeholder="ES..." />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">IVA (%)</label>
                  <input type="number" value={settings.ivaRate} onChange={(e) => setSettings({...settings, ivaRate: Number(e.target.value)})} className="w-full border-gray-200 rounded-lg p-2.5 text-sm border" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">IRPF (%)</label>
                  <input type="number" value={settings.irpfRate} onChange={(e) => setSettings({...settings, irpfRate: Number(e.target.value)})} className="w-full border-gray-200 rounded-lg p-2.5 text-sm border" />
                </div>
              </div>
              <div>
                 <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Texto Legal</h3>
                 <textarea value={settings.legalText} onChange={(e) => setSettings({...settings, legalText: e.target.value})} rows={5} className="w-full border-gray-200 rounded-lg p-2.5 text-xs text-gray-600 leading-relaxed border" />
              </div>
            </div>
            <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center">
              <button 
                onClick={() => { setIsSettingsOpen(false); setIsPasswordModalOpen(true); }} 
                className="text-xs font-bold text-gray-500 hover:text-gray-800 flex items-center gap-1"
              >
                <KeyRound size={14} /> CAMBIAR CONTRASEÑA
              </button>
              <button onClick={() => setIsSettingsOpen(false)} className="px-6 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-black transition-colors">Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* CHANGE PASSWORD MODAL */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <KeyRound size={18} className="text-indigo-600"/> Actualizar Contraseña
              </h3>
            </div>
            <form onSubmit={handleChangePassword} className="p-6 space-y-4">
              <div>
                 <label className="block text-xs font-bold text-gray-500 mb-1">Contraseña Actual</label>
                 <input 
                    type="password" 
                    value={currentPassInput}
                    onChange={(e) => setCurrentPassInput(e.target.value)}
                    className="w-full border-gray-200 rounded-lg p-2.5 text-sm border"
                    autoFocus
                 />
              </div>
              <div>
                 <label className="block text-xs font-bold text-gray-500 mb-1">Nueva Contraseña</label>
                 <input 
                    type="password" 
                    value={newPassInput}
                    onChange={(e) => setNewPassInput(e.target.value)}
                    className="w-full border-gray-200 rounded-lg p-2.5 text-sm border"
                    placeholder="Mínimo 4 caracteres"
                 />
              </div>

              {passChangeError && (
                <div className="text-xs text-rose-500 font-medium bg-rose-50 p-2 rounded">
                  {passChangeError}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button 
                  type="button"
                  onClick={() => { setIsPasswordModalOpen(false); setPassChangeError(''); setCurrentPassInput(''); setNewPassInput(''); }}
                  className="flex-1 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-bold hover:bg-gray-200"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="flex-1 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700"
                >
                  Actualizar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LOAD CLIENT MODAL */}
      {isClientModalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[80vh] flex flex-col">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-bold text-gray-800">Seleccionar Cliente</h3>
              <button onClick={() => setIsClientModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="p-2 overflow-y-auto flex-1">
              {savedClients.length === 0 ? (
                <div className="p-8 text-center text-gray-400 text-sm">No hay clientes guardados.</div>
              ) : (
                savedClients.map((client, idx) => (
                  <button 
                    key={idx} 
                    onClick={() => loadClient(client)}
                    className="w-full text-left p-3 hover:bg-indigo-50 rounded-lg transition-colors group mb-1"
                  >
                    <div className="font-bold text-gray-700 group-hover:text-indigo-700">{client.name}</div>
                    <div className="text-xs text-gray-400">{client.nif}</div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;