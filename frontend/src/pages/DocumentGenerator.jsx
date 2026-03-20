import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { FileText, ChevronRight, Sparkles, Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

export default function DocumentGenerator() {
  const { user } = useOutletContext();
  const [requirements, setRequirements] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const templates = [
    { id: 'nda', name: 'Non-Disclosure Agreement (NDA)' },
    { id: 'lease', name: 'Residential Lease Agreement' },
    { id: 'employment', name: 'Employment Contract' },
    { id: 'sla', name: 'Service Level Agreement (SLA)' },
    { id: 'eviction', name: 'Legal Notice for Eviction' },
    { id: 'affidavit', name: 'Affidavit for Change of Name' },
  ];

  const handleGenerate = () => {
    if (!requirements.trim() && !selectedTemplate) {
      toast.error('Please provide requirements or select a template');
      return;
    }
    toast.success('Generating document... (Feature in progress)');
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
                  onClick={() => setSelectedTemplate(template.id)}
                  className={`flex items-center justify-between p-4 rounded-lg border cursor-pointer transition-colors ${
                    selectedTemplate === template.id
                      ? 'border-teal-500 bg-teal-50'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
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
              placeholder="Describe the legal document you want to generate..."
              className="min-h-[250px] mb-4 bg-slate-50 border-slate-200"
              data-testid="requirements-input"
            />

            <Button 
              onClick={handleGenerate}
              className="w-full bg-teal-500 hover:bg-teal-600 text-white"
              data-testid="generate-document-button"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Generate Legal Document
            </Button>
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
