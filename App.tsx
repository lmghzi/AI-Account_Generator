import React, { useState, useCallback, useEffect } from 'react';
import type { PasswordOptions, UserInfo, GeneratedCredentials, WalletEntry } from './types';
import { generateCredentials } from './services/geminiService';

const App: React.FC = () => {
  const [userInfo, setUserInfo] = useState<UserInfo>({
    firstName: '',
    lastName: '',
    interests: '',
  });
  const [passwordOptions, setPasswordOptions] = useState<PasswordOptions>({
    length: 16,
    includeNumbers: true,
    includeSymbols: true,
  });
  const [generated, setGenerated] = useState<GeneratedCredentials | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [wallet, setWallet] = useState<WalletEntry[]>([]);
  const [isCurrentSaved, setIsCurrentSaved] = useState(false);
  
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  
  useEffect(() => {
    try {
      const savedWallet = localStorage.getItem('ai-account-wallet');
      if (savedWallet) {
        setWallet(JSON.parse(savedWallet));
      }
    } catch (error) {
      console.error("Failed to parse wallet from localStorage", error);
      localStorage.removeItem('ai-account-wallet');
    }
    
    const savedApiKey = localStorage.getItem('gemini-api-key');
    if (savedApiKey) {
        setApiKey(savedApiKey);
        setApiKeyInput(savedApiKey);
    } else {
        setShowApiKeyModal(true);
    }
  }, []);
  
  const handleSaveApiKey = () => {
    if (apiKeyInput.trim()) {
        const trimmedKey = apiKeyInput.trim();
        setApiKey(trimmedKey);
        localStorage.setItem('gemini-api-key', trimmedKey);
        setShowApiKeyModal(false);
        setError(null);
    } else {
        setError("API Key cannot be empty.");
    }
  };

  const handleUserInfoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUserInfo({ ...userInfo, [e.target.name]: e.target.value });
  };

  const handlePasswordOptionsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPasswordOptions({ ...passwordOptions, [e.target.name]: e.target.checked });
  };

  const handlePasswordLengthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPasswordOptions({ ...passwordOptions, length: parseInt(e.target.value, 10) });
  };
  
  const copyToClipboard = useCallback((text: string, id: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey) {
      setError("Please provide your Google AI Studio API Key to proceed.");
      setShowApiKeyModal(true);
      return;
    }
    if (!userInfo.interests) {
      setError("Please tell us about your interests.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setGenerated(null);
    setIsCurrentSaved(false);

    try {
      const result = await generateCredentials(userInfo, passwordOptions, apiKey);
      setGenerated(result);
    } catch (err: any) {
      let message = err.message || 'An unexpected error occurred.';
      if (message.includes('API key') || message.toLowerCase().includes('permission denied') || err.toString().includes('400')) {
        message = 'The API Key appears to be invalid. Please check and re-enter it.';
        setShowApiKeyModal(true);
      }
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveToWallet = () => {
    if (!generated) return;
    const newEntry: WalletEntry = {
      id: `${Date.now()}`,
      userInfo,
      credentials: generated,
    };
    const updatedWallet = [...wallet, newEntry];
    setWallet(updatedWallet);
    localStorage.setItem('ai-account-wallet', JSON.stringify(updatedWallet));
    setIsCurrentSaved(true);
  };

  const handleClearWallet = () => {
    setWallet([]);
    localStorage.removeItem('ai-account-wallet');
  }

  const renderCredentialItem = (label: string, value: string, uniqueId: string, iconClass: string) => (
    <div className="flex items-center bg-black/20 border border-white/20 rounded-md overflow-hidden">
      <div className="w-12 h-11 flex items-center justify-center text-xl text-gray-300 bg-white/5 border-r border-white/20" aria-hidden="true">
        <i className={iconClass}></i>
      </div>
      <p className="flex-grow px-4 py-2 font-mono text-gray-100 text-sm truncate" title={value}>
        {value}
      </p>
      <button 
        onClick={() => copyToClipboard(value, uniqueId)} 
        className="p-3 text-gray-400 hover:text-white transition group"
        aria-label={`Copy ${label}`}
      >
        <span className="sr-only">Copy {label}</span>
        {copied === uniqueId ? <i className="fa-solid fa-check text-green-400 w-5 h-5"></i> : <i className="fa-solid fa-copy w-5 h-5 group-hover:text-purple-400"></i>}
      </button>
    </div>
  );

  const ApiKeyModal = () => (
    <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        aria-modal="true"
        role="dialog"
      >
      <div className="bg-gradient-to-br from-gray-900 via-blue-900/40 to-gray-900 border border-white/20 rounded-2xl shadow-2xl p-6 sm:p-8 max-w-md w-full relative">
        <h2 className="text-2xl font-bold text-center mb-2 text-blue-300">Google AI Studio API Key</h2>
        <p className="text-gray-400 text-center mb-6 text-sm">
            Please enter your API key to use the generator. Your key is saved securely in your browser's local storage and is never sent to our servers.
        </p>
        <div className="space-y-4">
            <div>
                <label htmlFor="apiKey" className="sr-only">API Key</label>
                <input 
                    type="password" 
                    name="apiKey" 
                    id="apiKey" 
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder="Enter your API Key here" 
                    className="w-full bg-black/30 border border-white/20 rounded-md px-4 py-2.5 text-gray-100 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition"
                />
            </div>
            <button 
                onClick={handleSaveApiKey} 
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-2.5 px-4 rounded-lg transition"
            >
                Save and Continue
            </button>
        </div>
        <p className="text-xs text-gray-500 text-center mt-4">
            Don't have a key? Get one from <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline">Google AI Studio</a>.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {showApiKeyModal && <ApiKeyModal />}
      <div className={`min-h-screen text-gray-100 p-4 sm:p-6 lg:p-8 flex flex-col transition-filter duration-300 ${showApiKeyModal ? 'blur-md pointer-events-none' : ''}`}>
        <div className="max-w-7xl mx-auto w-full flex-grow">
          <header className="text-center mb-10 relative">
            <div className="inline-flex items-center gap-3 mb-2">
              <i className="fa-solid fa-key text-3xl text-purple-400"></i>
              <h1 className="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 text-transparent bg-clip-text">
                AI Account Generator
              </h1>
            </div>
            <p className="text-lg text-gray-300">
              Create unique usernames and secure passwords with the power of AI.
            </p>
            <button onClick={() => setShowApiKeyModal(true)} className="absolute top-0 right-0 -mt-2 sm:mt-0 bg-white/10 hover:bg-white/20 text-white font-semibold py-2 px-4 rounded-lg transition text-sm flex items-center gap-2" title="Manage API Key">
                <i className="fa-solid fa-gear"></i>
                <span className="hidden sm:inline">Manage API Key</span>
            </button>
          </header>

          <main className="bg-white/10 p-6 sm:p-8 rounded-3xl border border-white/20 backdrop-blur-lg shadow-2xl">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Form Column */}
              <div>
                <h2 className="text-2xl font-semibold mb-6 text-blue-300">1. Your Details</h2>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <label htmlFor="firstName" className="block text-sm font-medium text-gray-300 mb-2">First Name (Optional)</label>
                    <input type="text" name="firstName" id="firstName" value={userInfo.firstName} onChange={handleUserInfoChange} className="w-full bg-black/20 border border-white/20 rounded-md px-4 py-2 text-gray-100 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition"/>
                  </div>
                  <div>
                    <label htmlFor="lastName" className="block text-sm font-medium text-gray-300 mb-2">Last Name (Optional)</label>
                    <input type="text" name="lastName" id="lastName" value={userInfo.lastName} onChange={handleUserInfoChange} className="w-full bg-black/20 border border-white/20 rounded-md px-4 py-2 text-gray-100 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition"/>
                  </div>
                  <div>
                    <label htmlFor="interests" className="block text-sm font-medium text-gray-300 mb-2">Interests</label>
                    <input type="text" name="interests" id="interests" value={userInfo.interests} onChange={handleUserInfoChange} placeholder="e.g., space, coding, hiking" required className="w-full bg-black/20 border border-white/20 rounded-md px-4 py-2 text-gray-100 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition"/>
                  </div>
                  
                  <div className="pt-4 border-t border-white/20">
                    <h3 className="text-lg font-medium text-gray-300 mb-4">Password Options</h3>
                    <div className="space-y-4">
                      <div>
                        <label htmlFor="length" className="flex justify-between text-sm font-medium text-gray-300 mb-2">
                          <span>Password Length</span>
                          <span className="font-bold text-purple-400">{passwordOptions.length}</span>
                        </label>
                        <input type="range" min="8" max="32" name="length" id="length" value={passwordOptions.length} onChange={handlePasswordLengthChange} className="w-full h-2 bg-black/30 rounded-lg appearance-none cursor-pointer accent-purple-500"/>
                      </div>
                      <div className="flex items-center gap-x-6">
                        <label className="flex items-center cursor-pointer">
                            <input type="checkbox" name="includeNumbers" checked={passwordOptions.includeNumbers} onChange={handlePasswordOptionsChange} className="sr-only peer"/>
                            <div className="relative w-11 h-6 bg-gray-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-purple-500 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                            <span className="ml-3 text-sm font-medium text-gray-300">Numbers</span>
                        </label>
                        <label className="flex items-center cursor-pointer">
                            <input type="checkbox" name="includeSymbols" checked={passwordOptions.includeSymbols} onChange={handlePasswordOptionsChange} className="sr-only peer"/>
                            <div className="relative w-11 h-6 bg-gray-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-purple-500 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                            <span className="ml-3 text-sm font-medium text-gray-300">Symbols</span>
                        </label>
                      </div>
                    </div>
                  </div>
                  
                  <button type="submit" disabled={isLoading || !apiKey} className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg transition duration-300 ease-in-out transform hover:scale-105">
                    {isLoading ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                        Generating...
                      </>
                    ) : (
                      <><i className="fa-solid fa-wand-magic-sparkles"></i> Generate</>
                    )}
                  </button>
                  {error && <p className="text-red-400 text-sm mt-4 text-center">{error}</p>}
                </form>
              </div>

              {/* Results Column */}
              <div className="space-y-6">
                <h2 className="text-2xl font-semibold text-blue-300 lg:mb-6">2. Your New Credentials</h2>
                
                {isLoading && (
                  <div className="flex flex-col items-center justify-center h-full text-center text-gray-300">
                      <i className="fa-solid fa-wand-magic-sparkles text-4xl text-purple-500 animate-pulse mb-4"></i>
                      <p className="font-semibold">AI is thinking...</p>
                      <p className="text-sm">Generating your new identity.</p>
                  </div>
                )}

                {!isLoading && !generated && (
                  <div className="flex flex-col items-center justify-center min-h-[300px] text-center text-gray-400 p-8 rounded-lg border-2 border-dashed border-white/20">
                    <p>Your generated credentials will appear here.</p>
                  </div>
                )}
                
                {generated && (
                  <div className="bg-black/20 border border-white/20 rounded-xl p-6 space-y-6">
                    <h3 className="text-xl font-bold text-center text-blue-300">🎉 Your New Credentials</h3>
                    
                    <div className="space-y-3">
                      {renderCredentialItem('Username', generated.usernames[0], `user-0`, 'fa-solid fa-user')}
                      {renderCredentialItem('Gmail', `${generated.usernames[0]}@gmail.com`, `email-gmail`, 'fa-brands fa-google')}
                      {renderCredentialItem('Password', generated.password, 'pass', 'fa-solid fa-key')}
                    </div>
                    
                    <div className="pt-4 border-t border-white/30">
                        <h4 className="text-md font-semibold text-gray-300 mb-3">Alternatives</h4>
                        <div className="space-y-3">
                            {generated.usernames.slice(1).map((username, index) => (
                              renderCredentialItem('Username', username, `user-${index + 1}`, 'fa-solid fa-user-plus')
                            ))}
                            {renderCredentialItem('Yahoo Mail', `${generated.usernames[0]}@yahoo.com`, 'email-yahoo', 'fa-brands fa-yahoo')}
                            {renderCredentialItem('Outlook Mail', `${generated.usernames[0]}@outlook.com`, 'email-outlook', 'fa-brands fa-windows')}
                            {renderCredentialItem('Yandex Mail', `${generated.usernames[0]}@yandex.com`, 'email-yandex', 'fa-brands fa-yandex')}
                        </div>
                    </div>

                    <button onClick={handleSaveToWallet} disabled={isCurrentSaved} className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg transition duration-300">
                      <i className={`fa-solid ${isCurrentSaved ? 'fa-check' : 'fa-save'}`}></i>
                      {isCurrentSaved ? 'Saved to Wallet' : 'Save to Wallet'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </main>
          
          {wallet.length > 0 && (
            <section className="mt-12 bg-white/10 p-6 sm:p-8 rounded-3xl border border-white/20 backdrop-blur-lg shadow-2xl">
              <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                <h2 className="text-3xl font-bold text-white"><i className="fa-solid fa-wallet mr-3 text-blue-300"></i>Saved Wallet</h2>
                <button onClick={handleClearWallet} className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition text-sm">
                  <i className="fa-solid fa-trash mr-2"></i>Clear Wallet
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {wallet.map(entry => {
                  const primaryUser = entry.credentials.usernames[0];
                  const altUsers = entry.credentials.usernames.slice(1);
                  return (
                    <div key={entry.id} className="bg-black/20 p-4 rounded-xl border border-white/20 space-y-3 flex flex-col">
                        <p className="text-xs text-gray-400 truncate" title={`Based on: ${entry.userInfo.interests}`}>
                          <i className="fa-solid fa-lightbulb mr-2"></i>
                          {entry.userInfo.interests}
                        </p>
                        <div className="space-y-2 flex-grow">
                          {renderCredentialItem('Username', primaryUser, `wallet-user-${entry.id}`, 'fa-solid fa-user')}
                          {renderCredentialItem('Gmail', `${primaryUser}@gmail.com`, `wallet-gmail-${entry.id}`, 'fa-brands fa-google')}
                          {renderCredentialItem('Password', entry.credentials.password, `wallet-pass-${entry.id}`, 'fa-solid fa-key')}
                        </div>
                        
                        {(altUsers.length > 0) && (
                          <div className="pt-3 mt-3 border-t border-white/30">
                              <h4 className="text-sm font-semibold text-gray-300 mb-2">Alternatives</h4>
                              <div className="space-y-2">
                                  {altUsers.map((username, index) => (
                                      renderCredentialItem('Username', username, `wallet-alt-user-${entry.id}-${index}`, 'fa-solid fa-user-plus')
                                  ))}
                                  {renderCredentialItem('Yahoo', `${primaryUser}@yahoo.com`, `wallet-yahoo-${entry.id}`, 'fa-brands fa-yahoo')}
                                  {renderCredentialItem('Outlook', `${primaryUser}@outlook.com`, `wallet-outlook-${entry.id}`, 'fa-brands fa-windows')}
                              </div>
                          </div>
                        )}
                    </div>
                  )
                })}
              </div>
            </section>
          )}
        </div>

        <footer className="text-center p-4 text-gray-400 mt-8">
          Made by Huda
          <a href="https://x.com/abdo69mx?s=08" target="_blank" rel="noopener noreferrer" className="ml-2 text-blue-400 hover:text-blue-300 transition">
            <i className="fa-brands fa-twitter"></i>
          </a>
        </footer>
      </div>
    </>
  );
};

export default App;