import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { FileText, ChevronRight, Sparkles, Lightbulb, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import axiosInstance from '@/lib/axios';

export default function DocumentGenerator() {
  const { user } = useOutletContext();
  const [requirements, setRequirements] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedDocument, setGeneratedDocument] = useState('');

  const templates = [
    { id: 'nda', name: 'Non-Disclosure Agreement (NDA)', prompt: 'Draft a Non-Disclosure Agreement between two parties for business collaboration' },
    { id: 'lease', name: 'Residential Lease Agreement', prompt: 'Draft a Residential Lease Agreement for an 11-month rental period' },
    { id: 'employment', name: 'Employment Contract', prompt: 'Draft an Employment Contract for a full-time employee' },
    { id: 'sla', name: 'Service Level Agreement (SLA)', prompt: 'Draft a Service Level Agreement for IT services' },
    { id: 'eviction', name: 'Legal Notice for Eviction', prompt: 'Draft a Legal Notice for Eviction under Indian law' },
    { id: 'affidavit', name: 'Affidavit for Change of Name', prompt: 'Draft an Affidavit for Change of Name as per Indian legal requirements' },
  ];

  const handleGenerate = async () => {
    if (!requirements.trim() && !selectedTemplate) {
      toast.error('Please provide requirements or select a template');
      return;
    }

    setIsGenerating(true);
    setGeneratedDocument('');

    try {
      const template = templates.find(t => t.id === selectedTemplate);
      const prompt = requirements.trim() || template?.prompt || '';
      
      toast.loading('Generating legal document...', { id: 'generate' });

      const response = await axiosInstance.post('/documents/generate', {
        prompt: `You are a professional Indian lawyer. ${prompt}. Include all necessary legal clauses, terms, and conditions. Format it professionally with proper sections.`,
        requirements: requirements
      });

      setGeneratedDocument(response.data.document);
      toast.success('Document generated successfully!', { id: 'generate' });
    } catch (error) {
      console.error('Generation failed:', error);
      toast.error('Failed to generate document', { id: 'generate' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([generatedDocument], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `legal_document_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Document downloaded');
  };

  return (
    <div className="h-full overflow-y-auto bg-white">
      <div className="p-8 max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Document Generator</h1>
        <p className="text-slate-600 mb-8">Draft high-quality legal documents in seconds using AI.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Quick Templates */}
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">Quick Templates</h2>
            <p className="text-sm text-slate-600 mb-6">Common legal document drafts.</p>

            <div className="space-y-2">
              {templates.map((template) => (
                <div
                  key={template.id}
                  onClick={() => {
                    setSelectedTemplate(template.id);
                    setRequirements(template.prompt);
                  }}
                  className={`flex items-center justify-between p-4 rounded-lg border cursor-pointer transition-colors ${
                    selectedTemplate === template.id
                      ? 'border-teal-500 bg-teal-50'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                  data-testid={`template-${template.id}`}
                >
                  <span className="font-medium text-slate-900">{template.name}</span>
                  <ChevronRight className="w-5 h-5 text-slate-400" />
                </div>
              ))}
            </div>
          </div>

          {/* Drafting Requirements */}
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">Drafting Requirements</h2>
            <p className="text-sm text-slate-600 mb-6">Describe the legal document you want to generate...</p>

            <Textarea
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              placeholder="Example: Draft a lease agreement for a 2BHK apartment in Mumbai for 11 months with 2 months security deposit..."
              className="min-h-[250px] mb-4 bg-slate-50 border-slate-200"
              disabled={isGenerating}
              data-testid="requirements-input"
            />

            <Button 
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full bg-teal-500 hover:bg-teal-600 text-white"
              data-testid="generate-document-button"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              {isGenerating ? 'Generating...' : 'Generate Legal Document'}
            </Button>

            {generatedDocument && (
              <div className="mt-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-slate-900">Generated Document:</h3>
                  <Button
                    onClick={handleDownload}
                    variant="outline"
                    size="sm"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
                <div className="bg-white p-4 rounded-lg border border-slate-200 max-h-96 overflow-y-auto">
                  <pre className="text-sm text-slate-800 whitespace-pre-wrap font-mono">
                    {generatedDocument}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Pro Tip */}
        <div className="mt-8 bg-gradient-to-br from-blue-600 to-blue-700 p-6 rounded-xl text-white">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold mb-2 flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                Pro Tip
              </h3>
              <p className="text-sm text-white/90">
                Be specific about parties, jurisdictions, and specific terms. For example: "Draft a lease agreement for a 2BHK in Bangalore for 11 months with 2 months security deposit."
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
