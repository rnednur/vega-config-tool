/**
 * AI Configuration Modal
 * Settings for AI provider, API key, and model selection
 */

import { useState, useEffect } from 'react';
import type { AIProvider } from '@/utils/aiService';

interface AIConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  provider: AIProvider;
  apiKey: string;
  model: string;
  aiEnabled: boolean;
  onSave: (config: { provider: AIProvider; apiKey: string; model: string; aiEnabled: boolean }) => void;
}

export function AIConfigModal({
  isOpen,
  onClose,
  provider: initialProvider,
  apiKey: initialApiKey,
  model: initialModel,
  aiEnabled: initialAIEnabled,
  onSave,
}: AIConfigModalProps) {
  const [provider, setProvider] = useState<AIProvider>(initialProvider);
  const [apiKey, setApiKey] = useState(initialApiKey);
  const [model, setModel] = useState(initialModel);
  const [aiEnabled, setAIEnabled] = useState(initialAIEnabled);

  // Update local state when props change
  useEffect(() => {
    setProvider(initialProvider);
    setApiKey(initialApiKey);
    setModel(initialModel);
    setAIEnabled(initialAIEnabled);
  }, [initialProvider, initialApiKey, initialModel, initialAIEnabled]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave({ provider, apiKey, model, aiEnabled });
    onClose();
  };

  const handleClearApiKey = () => {
    if (window.confirm('Clear saved API key from browser storage?')) {
      setApiKey('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">AI Configuration</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            aria-label="Close"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* AI Enable/Disable Toggle */}
          <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded">
            <div>
              <div className="font-medium text-sm">Enable GenAI Mode</div>
              <div className="text-xs text-gray-600">Use AI for advanced natural language understanding</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={aiEnabled}
                onChange={(e) => setAIEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {!aiEnabled && (
            <div className="p-3 bg-gray-50 border border-gray-200 rounded text-xs text-gray-600">
              💡 GenAI mode is disabled. Using free regex-based pattern matching.
            </div>
          )}

          {aiEnabled && (
            <>
              {/* Provider Selection */}
              <div>
            <label className="block text-sm font-medium mb-2">AI Provider</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setProvider('openrouter')}
                className={`px-3 py-2 text-sm rounded border ${
                  provider === 'openrouter'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                OpenRouter
              </button>
              <button
                onClick={() => setProvider('openai')}
                className={`px-3 py-2 text-sm rounded border ${
                  provider === 'openai'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                OpenAI
              </button>
              <button
                onClick={() => setProvider('anthropic')}
                className={`px-3 py-2 text-sm rounded border ${
                  provider === 'anthropic'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                Anthropic
              </button>
            </div>
          </div>

          {/* API Key */}
          <div>
            <label className="block text-sm font-medium mb-2">
              API Key {apiKey && <span className="text-green-600 text-xs">✓ Saved</span>}
            </label>
            <div className="space-y-2">
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={
                  provider === 'openrouter'
                    ? 'sk-or-...'
                    : provider === 'openai'
                    ? 'sk-...'
                    : 'sk-ant-...'
                }
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex items-center justify-between">
                {provider === 'openrouter' && (
                  <a
                    href="https://openrouter.ai/keys"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-600 hover:text-blue-700 underline"
                  >
                    Get OpenRouter API key →
                  </a>
                )}
                {provider === 'openai' && (
                  <a
                    href="https://platform.openai.com/api-keys"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-600 hover:text-blue-700 underline"
                  >
                    Get OpenAI API key →
                  </a>
                )}
                {provider === 'anthropic' && (
                  <a
                    href="https://console.anthropic.com/settings/keys"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-600 hover:text-blue-700 underline"
                  >
                    Get Anthropic API key →
                  </a>
                )}
                {apiKey && (
                  <button
                    onClick={handleClearApiKey}
                    className="text-xs text-red-600 hover:text-red-700 underline"
                  >
                    Clear key
                  </button>
                )}
              </div>
              {apiKey && (
                <p className="text-xs text-gray-500">
                  🔒 Saved in sessionStorage (cleared when browser closes)
                </p>
              )}
            </div>
          </div>

          {/* Model */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Model (optional)
            </label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={
                provider === 'openrouter'
                  ? 'anthropic/claude-3.5-sonnet (default)'
                  : provider === 'openai'
                  ? 'gpt-4 (default)'
                  : 'claude-3-5-sonnet-20241022 (default)'
              }
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {provider === 'openrouter' && (
              <div className="mt-2">
                <a
                  href="https://openrouter.ai/models"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 hover:text-blue-700 underline"
                >
                  Browse available models →
                </a>
                <p className="text-xs text-gray-500 mt-1">
                  Recommended: anthropic/claude-3.5-sonnet
                </p>
              </div>
            )}
          </div>

              {/* Info box */}
              <div className="p-3 bg-blue-50 border border-blue-200 rounded">
                <p className="text-xs text-blue-800">
                  <strong>Privacy:</strong> Your API key is stored in sessionStorage and
                  cleared when you close the browser. API requests are made directly from
                  your browser to the provider.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 p-4 border-t bg-gray-50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 text-sm text-white bg-blue-600 rounded hover:bg-blue-700"
          >
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
}
