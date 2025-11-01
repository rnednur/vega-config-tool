import { useState, useEffect } from 'react';
import { useWidgetStore } from '@/store/widgetStore';
import { parseNLToPlan, applyPlan } from '@/utils/nlPlanner';
import { parseNLWithAI, editSpecWithAI, type AIProvider } from '@/utils/aiService';
import { VoiceInputField } from '@/components/VoiceInputField';
import { AIConfigModal } from '@/components/AIConfigModal';

// Storage keys
// API keys use sessionStorage for security (cleared on browser close)
// Other preferences use localStorage for convenience
const STORAGE_KEYS = {
  AI_MODE: 'vega_widget_ai_mode',
  AI_PROVIDER: 'vega_widget_ai_provider',
  AI_API_KEY: 'vega_widget_ai_api_key', // Now in sessionStorage
  AI_MODEL: 'vega_widget_ai_model',
};

export function AIPanel() {
  const builderState = useWidgetStore((state) => state.builderState);
  const vegaSpec = useWidgetStore((state) => state.vegaSpec);
  const dataFields = useWidgetStore((state) => state.dataFields);
  const lastPlan = useWidgetStore((state) => state.lastPlan);
  const setBuilderState = useWidgetStore((state) => state.setBuilderState);
  const setSpec = useWidgetStore((state) => state.setSpec);
  const setLastPlan = useWidgetStore((state) => state.setLastPlan);
  const captureSnapshot = useWidgetStore((state) => state.captureSnapshot);

  const [command, setCommand] = useState('');
  const [aiEnabled, setAIEnabled] = useState(() => {
    return localStorage.getItem(STORAGE_KEYS.AI_MODE) === 'ai';
  });
  const [provider, setProvider] = useState<AIProvider>(() => {
    return (localStorage.getItem(STORAGE_KEYS.AI_PROVIDER) as AIProvider) || 'openrouter';
  });
  const [apiKey, setApiKey] = useState(() => {
    // Use sessionStorage for API keys (more secure - cleared on browser close)
    return sessionStorage.getItem(STORAGE_KEYS.AI_API_KEY) || '';
  });
  const [model, setModel] = useState(() => {
    return localStorage.getItem(STORAGE_KEYS.AI_MODEL) || '';
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasAcknowledgedPrivacy, setHasAcknowledgedPrivacy] = useState(() =>
    localStorage.getItem('ai_privacy_acknowledged') === 'true'
  );
  const [lastResponse, setLastResponse] = useState<string>('');
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  // Compute mode based on aiEnabled and apiKey
  const mode = aiEnabled && apiKey.trim() ? 'ai' : 'regex';

  // Persist settings to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.AI_MODE, aiEnabled ? 'ai' : 'regex');
  }, [aiEnabled]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.AI_PROVIDER, provider);
  }, [provider]);

  useEffect(() => {
    // Store API key in sessionStorage (cleared on browser close for security)
    sessionStorage.setItem(STORAGE_KEYS.AI_API_KEY, apiKey);
  }, [apiKey]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.AI_MODEL, model);
  }, [model]);

  const fieldNames = dataFields.map((f) => f.name);

  // Detect if current spec is a complex/custom spec that can't be represented in BuilderState
  const isCustomSpec = !!(
    vegaSpec.facet ||
    vegaSpec.layer ||
    vegaSpec.hconcat ||
    vegaSpec.vconcat ||
    vegaSpec.repeat ||
    (vegaSpec.transform && vegaSpec.transform.length > 3) ||
    (vegaSpec.data && (vegaSpec.data as any).url)
  );

  // Auto-switch to GenAI mode when custom spec is detected
  useEffect(() => {
    if (isCustomSpec && mode === 'regex') {
      setMode('ai');
    }
  }, [isCustomSpec, mode]);

  const handleSaveConfig = (config: { provider: AIProvider; apiKey: string; model: string; aiEnabled: boolean }) => {
    setProvider(config.provider);
    setApiKey(config.apiKey);
    setModel(config.model);
    setAIEnabled(config.aiEnabled);
  };

  const handleApplyCommand = async (voiceTranscript?: string) => {
    // Use voice transcript if provided, otherwise use command state
    const commandText = voiceTranscript || command;
    console.log('[AIPanel] handleApplyCommand called with:', { voiceTranscript, command, commandText });

    if (!commandText.trim()) {
      console.log('[AIPanel] Command is empty, returning');
      return;
    }

    // Privacy notice for AI features
    if (mode === 'ai' && !hasAcknowledgedPrivacy) {
      const providerName = provider === 'openrouter' ? 'OpenRouter' : provider === 'openai' ? 'OpenAI' : 'Anthropic';
      const confirmed = window.confirm(
        `⚠️ Privacy Notice\n\n` +
        `Using AI features will send your chart data (field names and types) and commands to ${providerName} for processing.\n\n` +
        `Your data will be processed according to their privacy policy. API requests are made directly from your browser.\n\n` +
        `Do you want to continue?`
      );

      if (!confirmed) return;

      localStorage.setItem('ai_privacy_acknowledged', 'true');
      setHasAcknowledgedPrivacy(true);
    }

    setError(null);

    try {
      // For GenAI mode with custom specs, use direct spec editing
      if (mode === 'ai' && isCustomSpec) {
        if (!apiKey.trim()) {
          setError('Please enter an API key');
          return;
        }

        setIsLoading(true);
        const result = await editSpecWithAI(commandText, vegaSpec, dataFields, {
          provider,
          apiKey,
          model: model || undefined,
        });
        setIsLoading(false);

        if (result.success && result.spec) {
          captureSnapshot(`AI: ${commandText}`);
          setSpec(result.spec, {});
          setLastPlan({
            intentText: commandText,
            confidence: 0.9,
            operations: [{ op: 'direct_spec_edit' as any, description: 'Modified spec directly with AI' }],
          });
          setLastResponse('Chart updated successfully with AI!');
          setCommand('');
        } else {
          setError(result.error || 'Failed to edit spec');
          setLastResponse('');
        }
        return;
      }

      // For regex mode with custom specs, warn user
      if (mode === 'regex' && isCustomSpec) {
        const confirmed = window.confirm(
          '⚠️ Warning: You are using a custom/complex spec.\n\n' +
          'Regex commands will regenerate the spec and LOSE customizations.\n\n' +
          'For custom specs, use GenAI mode instead. Continue anyway?'
        );
        if (!confirmed) return;
      }

      // Standard flow for simple specs or regex mode
      let plan;

      if (mode === 'regex') {
        // Use regex-based parsing
        plan = parseNLToPlan(commandText, fieldNames, builderState);
      } else {
        // Use GenAI for simple specs
        if (!apiKey.trim()) {
          setError('Please enter an API key');
          return;
        }

        setIsLoading(true);
        plan = await parseNLWithAI(commandText, fieldNames, builderState, dataFields, {
          provider,
          apiKey,
          model: model || undefined,
        });
        setIsLoading(false);
      }

      const nextState = applyPlan(builderState, plan, dataFields);

      captureSnapshot(`AI: ${commandText}`);
      setLastPlan(plan);
      setBuilderState(nextState);
      setLastResponse(`Applied command: ${commandText}`);
      setCommand('');
    } catch (err) {
      setIsLoading(false);
      setError(err instanceof Error ? err.message : 'Failed to process command');
      setLastResponse('');
      console.error('AI command error:', err);
    }
  };

  const SUGGESTIONS = [
    'change to line chart',
    'color by Region',
    'top 10 by Sales',
    'make West blue and East orange',
    'sort by Sales descending',
    'use viridis color scheme',
  ];

  return (
    <div className="space-y-4">
      {isCustomSpec && (
        <div className="p-3 bg-blue-50 border border-blue-300 rounded">
          <div className="flex items-start gap-2">
            <span className="text-blue-600 font-bold">ℹ️</span>
            <div className="flex-1">
              <p className="text-xs font-semibold text-blue-800 mb-1">
                Custom Spec Detected
              </p>
              <p className="text-xs text-blue-700">
                Complex spec detected (faceted/layered/external data).
                {mode === 'ai'
                  ? ' GenAI mode will modify your spec directly while preserving its structure! ✨'
                  : ' Regex mode will regenerate the spec. Switch to GenAI mode for better results!'
                }
              </p>
            </div>
          </div>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold">Natural Language Commands</h3>
            <p className="text-xs text-gray-500">
              {mode === 'ai' ? (
                <span className="text-green-600">✓ GenAI Mode Active</span>
              ) : (
                <span>Regex Mode (Free)</span>
              )}
            </p>
          </div>
          <button
            onClick={() => setIsConfigModalOpen(true)}
            className="flex items-center gap-1 px-3 py-1.5 text-xs text-gray-700 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 rounded border border-gray-300"
            title="Configure AI settings"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            AI Settings
          </button>
        </div>

        <VoiceInputField
          value={command}
          onChange={setCommand}
          onSubmit={handleApplyCommand}
          placeholder={
            mode === 'regex'
              ? 'e.g., "change to line chart", "color by Region", "top 10 by Sales"'
              : 'e.g., "Show me a scatter plot of Sales vs Profit colored by Region with a logarithmic y-axis"'
          }
          disabled={isLoading}
          isLoading={isLoading}
        />

        {error && (
          <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
            {error}
          </div>
        )}
      </div>

      {lastPlan && (
        <div className="p-3 bg-gray-50 border border-gray-200 rounded">
          <div className="text-xs font-semibold mb-1">Last Plan</div>
          <div className="text-xs text-gray-600 mb-2">
            Intent: {lastPlan.intentText}
          </div>
          <div className="text-xs text-gray-600 mb-2">
            Confidence: {Math.round((lastPlan.confidence ?? 0) * 100)}%
          </div>
          <details className="text-xs">
            <summary className="cursor-pointer text-blue-600 hover:text-blue-700">
              Show operations ({lastPlan.operations.length})
            </summary>
            <pre className="mt-2 p-2 bg-white border rounded text-xs overflow-auto">
              {JSON.stringify(lastPlan.operations, null, 2)}
            </pre>
          </details>
        </div>
      )}

      <div>
        <h4 className="text-xs font-semibold mb-2">Quick Commands</h4>
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => setCommand(suggestion)}
              className="px-2 py-1 text-xs bg-gray-100 border border-gray-300 rounded hover:bg-gray-200"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t pt-4">
        <h4 className="text-xs font-semibold mb-2">Available Fields</h4>
        <div className="flex flex-wrap gap-1">
          {dataFields.map((field) => (
            <span
              key={field.name}
              className="px-2 py-1 text-xs bg-blue-50 border border-blue-200 rounded"
              title={`Type: ${field.inferredType}`}
            >
              {field.name}
            </span>
          ))}
        </div>
      </div>

      {/* AI Configuration Modal */}
      <AIConfigModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        provider={provider}
        apiKey={apiKey}
        model={model}
        aiEnabled={aiEnabled}
        onSave={handleSaveConfig}
      />
    </div>
  );
}
