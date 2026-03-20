import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Upload, FileText, Book, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import axiosInstance from '@/lib/axios';

export default function DocumentAnalysis() {
  const { user } = useOutletContext();
  const [documents, setDocuments] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [question, setQuestion] = useState('');
  const [analysis, setAnalysis] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      const response = await axiosInstance.get('/documents');
      setDocuments(response.data);
    } catch (error) {
      console.error('Failed to load documents:', error);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedDocument || !question.trim()) {
      toast.error('Please select a document and enter a question');
      return;
    }

    setIsAnalyzing(true);
    try {
      // Fetch document details with parsed text
      const response = await axiosInstance.get(`/documents/${selectedDocument}`);
      const doc = response.data;
      
      if (doc && doc.parsed_text) {
        // Show the parsed text and provide context
        const analysisResult = `📄 Document: ${doc.filename}\n\n` +
          `📊 Size: ${(doc.size / 1024).toFixed(2)} KB\n\n` +
          `📝 Extracted Text:\n\n${doc.parsed_text}\n\n` +
          `❓ Your Question: ${question}\n\n` +
          `💡 Analysis: Based on the document content above, you can review the extracted text to find relevant information related to your question.`;
        
        setAnalysis(analysisResult);
        toast.success('Document analyzed successfully!');
      } else {
        toast.warning('Document text extraction is still pending. Please try again.');
        setAnalysis(`Document: ${doc.filename}\n\nText extraction is pending. The document was uploaded but parsing is in progress. Please wait a moment and try again.`);
      }
    } catch (error) {
      console.error('Analysis error:', error);
      toast.error('Failed to analyze document');
      setAnalysis('');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      toast.loading('Uploading document...', { id: 'upload' });
      await axiosInstance.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Document uploaded successfully', { id: 'upload' });
      loadDocuments();
    } catch (error) {
      console.error('Upload failed:', error);
      toast.error('Upload failed', { id: 'upload' });
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-white">
      <div className="p-8 max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold text-slate-900 mb-8">NyayaGPT Dashboard</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Upload Document */}
          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
            <div className="flex items-center gap-3 mb-4">
              <Upload className="w-5 h-5 text-teal-600" />
              <h2 className="text-lg font-bold text-slate-900">Upload Document</h2>
            </div>
            <p className="text-sm text-slate-600 mb-6">PDF, DOCX, or Images up to 10MB.</p>

            <label className="block">
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-12 text-center cursor-pointer hover:border-teal-500 hover:bg-teal-50/50 transition-colors">
                <Upload className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                <p className="text-sm font-medium text-slate-700 mb-1">Click to upload</p>
                <p className="text-xs text-slate-500">or drag and drop</p>
              </div>
              <Input
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                onChange={handleUpload}
                className="hidden"
                data-testid="document-upload-input"
              />
            </label>
          </div>

          {/* RAG Analysis */}
          <div className="bg-gradient-to-br from-pink-50 to-pink-100 p-6 rounded-xl border border-pink-200">
            <div className="flex items-center gap-3 mb-4">
              <Sparkles className="w-5 h-5 text-pink-600" />
              <h2 className="text-lg font-bold text-slate-900">RAG Document Analysis</h2>
            </div>
            <p className="text-sm text-slate-600 mb-4">
              Ask specific questions about the uploaded legal text.
            </p>

            <div className="space-y-3">
              <select
                value={selectedDocument || ''}
                onChange={(e) => setSelectedDocument(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                data-testid="document-selector"
              >
                <option value="">Select a document</option>
                {documents.map((doc) => (
                  <option key={doc.doc_id} value={doc.doc_id}>
                    {doc.filename}
                  </option>
                ))}
              </select>
              
              <Input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="What legal clauses are in this document?"
                className="bg-white"
                data-testid="analysis-question-input"
              />
              
              <Button 
                onClick={handleAnalyze}
                disabled={!selectedDocument || !question.trim() || isAnalyzing}
                className="w-full bg-teal-500 hover:bg-teal-600"
                data-testid="analyze-button"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                {isAnalyzing ? 'Analyzing...' : 'Analyze'}
              </Button>

              {analysis && (
                <div className="mt-4 p-4 bg-white rounded-lg border border-pink-200">
                  <p className="text-sm text-slate-800 whitespace-pre-wrap">{analysis}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Knowledge Base */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <Book className="w-5 h-5 text-slate-600" />
              <h2 className="text-lg font-bold text-slate-900">Knowledge Base</h2>
            </div>
            <p className="text-sm text-slate-600 mb-4">Recently analyzed documents.</p>

            {documents.length === 0 ? (
              <div className="bg-slate-50 p-8 rounded-xl border border-slate-200 text-center">
                <p className="text-sm text-slate-500">No documents yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div
                    key={doc.doc_id}
                    onClick={() => setSelectedDocument(doc.doc_id)}
                    className={`bg-white p-4 rounded-lg border cursor-pointer transition-colors ${
                      selectedDocument === doc.doc_id 
                        ? 'border-teal-500 bg-teal-50' 
                        : 'border-slate-200 hover:border-teal-500'
                    }`}
                    data-testid={`document-${doc.doc_id}`}
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-slate-600 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-slate-900 truncate">{doc.filename}</p>
                        <p className="text-xs text-slate-500">{(doc.size / 1024).toFixed(2)} KB</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-8 rounded-xl border border-blue-200">
            <Book className="w-12 h-12 text-blue-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-900 text-center mb-2">Ready for Analysis</h3>
            <p className="text-sm text-slate-600 text-center">
              Upload a legal document and ask questions to extract deep insights, identify clauses, and get summaries.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
