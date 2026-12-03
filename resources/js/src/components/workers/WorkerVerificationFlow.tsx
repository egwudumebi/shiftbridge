import { useState, useEffect, useRef } from 'react';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ShieldCheck,
  Upload,
  Camera,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { VerifiedBadge } from './VerifiedBadge';
import { CameraCaptureModal } from './CameraCaptureModal';

interface Verification {
  id: string;
  worker_id: string;
  id_type: string | null;
  id_document_url: string | null;
  id_selfie_url: string | null;
  id_status: string;
  background_check_status: string;
  verification_status: string;
  consent_given: boolean;
  id_rejection_reason: string | null;
  created_at: string;
}

export const WorkerVerificationFlow = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [verification, setVerification] = useState<Verification | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  
  const [formData, setFormData] = useState({
    idType: '',
    consentGiven: false,
  });
  
  const [idDocument, setIdDocument] = useState<File | null>(null);
  const [selfieImage, setSelfieImage] = useState<File | null>(null);
  const [selfiePreviewUrl, setSelfiePreviewUrl] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const selfieFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) {
      fetchVerification();
    }
  }, [user]);

  const fetchVerification = async () => {
    try {
      const data = unwrapData<Verification>(await apiClient.get('/verification'));
      if (data) {
        setVerification(data);
        determineStep(data);
      }
    } catch (error) {
      console.error('Error fetching verification:', error);
    } finally {
      setLoading(false);
    }
  };

  const determineStep = (v: Verification) => {
    if (v.verification_status === 'verified') {
      setCurrentStep(4);
    } else if (v.id_document_url && v.id_selfie_url) {
      setCurrentStep(3);
    } else if (v.consent_given) {
      setCurrentStep(2);
    } else {
      setCurrentStep(1);
    }
  };

  const startVerification = async () => {
    if (!formData.consentGiven) {
      toast({
        title: 'Consent Required',
        description: 'Please agree to the terms to proceed with verification.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const data = unwrapData<Verification>(await apiClient.put('/verification', {
        consent_given: true,
        verification_status: 'pending',
      }));
      if (data) {
        setVerification(data);
      }
      setCurrentStep(2);
      toast({ title: 'Verification started' });
    } catch (error) {
      console.error('Error starting verification:', error);
      toast({
        title: 'Error',
        description: 'Failed to start verification process.',
        variant: 'destructive',
      });
    }
  };

  const uploadDocument = async (file: File, type: 'id' | 'selfie') => {
    const formDataPayload = new FormData();
    formDataPayload.append('file', file);
    formDataPayload.append('kind', type === 'id' ? 'id_document' : 'id_selfie');
    const data = unwrapData<Verification>(await apiClient.post('/verification/upload', formDataPayload));
    return data;
  };

  const submitDocuments = async () => {
    if (!idDocument || !selfieImage || !formData.idType) {
      toast({
        title: 'Missing Documents',
        description: 'Please upload both ID document and selfie.',
        variant: 'destructive',
      });
      return;
    }

    setUploading(true);
    try {
      await uploadDocument(idDocument, 'id');
      await uploadDocument(selfieImage, 'selfie');
      const updated = unwrapData<Verification>(await apiClient.put('/verification', {
        id_type: formData.idType,
        verification_status: 'pending',
      }));
      if (updated) {
        setVerification(updated);
      }

      await fetchVerification();
      setCurrentStep(3);
      toast({
        title: 'Documents Submitted',
        description: 'Your documents are now being reviewed.',
      });
    } catch (error) {
      console.error('Error uploading documents:', error);
      toast({
        title: 'Upload Failed',
        description: getApiErrorMessage(error) || 'Could not upload documents. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  const getStepStatus = (step: number) => {
    if (currentStep > step) return 'completed';
    if (currentStep === step) return 'current';
    return 'upcoming';
  };

  const steps = [
    { number: 1, title: 'Consent', description: 'Agree to background check' },
    { number: 2, title: 'ID Upload', description: 'Upload ID & selfie' },
    { number: 3, title: 'Review', description: 'Verification in progress' },
    { number: 4, title: 'Complete', description: 'Verified status' },
  ];

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Progress Steps */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-6">
            {steps.map((step, index) => (
              <div key={step.number} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                      getStepStatus(step.number) === 'completed'
                        ? 'bg-primary border-primary text-primary-foreground'
                        : getStepStatus(step.number) === 'current'
                        ? 'border-primary text-primary'
                        : 'border-muted-foreground/30 text-muted-foreground'
                    }`}
                  >
                    {getStepStatus(step.number) === 'completed' ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      step.number
                    )}
                  </div>
                  <div className="mt-2 text-center">
                    <p className="text-sm font-medium">{step.title}</p>
                    <p className="text-xs text-muted-foreground hidden sm:block">
                      {step.description}
                    </p>
                  </div>
                </div>
                {index < steps.length - 1 && (
                  <ChevronRight className="h-5 w-5 mx-2 text-muted-foreground/50" />
                )}
              </div>
            ))}
          </div>
          <Progress value={(currentStep / 4) * 100} className="h-2" />
        </CardContent>
      </Card>

      {/* Step Content */}
      {currentStep === 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" />
              Start Verification
            </CardTitle>
            <CardDescription>
              Complete verification to earn a verified badge and access more opportunities.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-muted/50 rounded-lg p-4 space-y-3">
              <h4 className="font-medium">What's included:</h4>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Government ID verification
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Selfie matching
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Background check
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Verified badge on your profile
                </li>
              </ul>
            </div>

            <div className="flex items-start space-x-3">
              <Checkbox
                id="consent"
                checked={formData.consentGiven}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, consentGiven: checked as boolean })
                }
              />
              <div className="space-y-1">
                <Label htmlFor="consent" className="text-sm font-medium cursor-pointer">
                  I consent to a background check
                </Label>
                <p className="text-xs text-muted-foreground">
                  By checking this box, you authorize us to conduct a background check
                  in accordance with applicable laws. Your information will be handled
                  securely and confidentially.
                </p>
              </div>
            </div>

            <Button 
              onClick={startVerification} 
              disabled={!formData.consentGiven}
              className="w-full"
            >
              Start Verification
              <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      )}

      {currentStep === 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Upload Documents
            </CardTitle>
            <CardDescription>
              Upload a clear photo of your government-issued ID and a selfie.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label>ID Type</Label>
              <Select
                value={formData.idType}
                onValueChange={(value) => setFormData({ ...formData, idType: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select ID type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="drivers_license">Driver's License</SelectItem>
                  <SelectItem value="passport">Passport</SelectItem>
                  <SelectItem value="state_id">State ID</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Government ID Photo</Label>
                <div className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    id="id-upload"
                    onChange={(e) => setIdDocument(e.target.files?.[0] || null)}
                  />
                  <label htmlFor="id-upload" className="cursor-pointer">
                    {idDocument ? (
                      <div className="space-y-2">
                        <CheckCircle2 className="h-8 w-8 mx-auto text-green-500" />
                        <p className="text-sm font-medium">{idDocument.name}</p>
                        <p className="text-xs text-muted-foreground">Click to change</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
                        <p className="text-sm font-medium">Upload ID Document</p>
                        <p className="text-xs text-muted-foreground">
                          PNG, JPG up to 10MB
                        </p>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Selfie Photo</Label>
                  {selfieImage && (
                    <button
                      type="button"
                      onClick={() => setIsCameraOpen(true)}
                      className="text-xs text-primary hover:underline flex items-center gap-1 font-medium"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      Retake with camera
                    </button>
                  )}
                </div>
                <div
                  onClick={() => {
                    if (!selfieImage) {
                      setIsCameraOpen(true);
                    }
                  }}
                  className={cn(
                    "border-2 border-dashed rounded-lg p-6 text-center transition-colors group",
                    selfieImage
                      ? "border-green-500/50 bg-green-50/30 dark:bg-green-950/20"
                      : "hover:border-primary cursor-pointer hover:bg-muted/30"
                  )}
                >
                  {selfieImage ? (
                    <div className="space-y-3">
                      {selfiePreviewUrl ? (
                        <div className="relative mx-auto w-24 h-24 rounded-full overflow-hidden border-2 border-green-500 shadow-md">
                          <img
                            src={selfiePreviewUrl}
                            alt="Selfie preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <CheckCircle2 className="h-8 w-8 mx-auto text-green-500" />
                      )}
                      <div>
                        <p className="text-sm font-medium text-foreground">{selfieImage.name}</p>
                        <p className="text-xs text-muted-foreground">Selfie photo captured</p>
                      </div>
                      <div className="flex items-center justify-center gap-2 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsCameraOpen(true);
                          }}
                          className="h-8 text-xs gap-1.5"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          Retake Photo
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 py-2">
                      <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto group-hover:scale-105 transition-transform">
                        <Camera className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-medium text-foreground">Open Camera for Selfie</p>
                      <p className="text-xs text-muted-foreground">
                        Click to activate webcam and capture your face photo
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-1">
                  <input
                    type="file"
                    accept="image/*"
                    ref={selfieFileInputRef}
                    className="hidden"
                    id="selfie-fallback-upload"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      if (file) {
                        setSelfieImage(file);
                        setSelfiePreviewUrl(URL.createObjectURL(file));
                      }
                    }}
                  />
                  <label
                    htmlFor="selfie-fallback-upload"
                    className="text-xs text-muted-foreground hover:text-foreground cursor-pointer flex items-center gap-1 transition-colors"
                  >
                    <Upload className="h-3 w-3" />
                    Or upload from device
                  </label>
                </div>
              </div>
            </div>

            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="font-medium mb-2">Photo Requirements:</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• ID must be clearly visible and not expired</li>
                <li>• All four corners of the ID must be visible</li>
                <li>• Selfie must clearly show your face</li>
                <li>• Good lighting, no glare or blur</li>
              </ul>
            </div>

            <Button
              onClick={submitDocuments}
              disabled={!idDocument || !selfieImage || !formData.idType || uploading}
              className="w-full"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  Submit Documents
                  <ChevronRight className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {currentStep === 3 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Verification In Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-full bg-yellow-500/20 flex items-center justify-center mx-auto mb-4">
                <Clock className="h-8 w-8 text-yellow-500" />
              </div>
              <h3 className="text-lg font-medium mb-2">We're reviewing your documents</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                This usually takes 1-3 business days. We'll notify you once your
                verification is complete.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <span>ID Document</span>
                <Badge variant="secondary">
                  <Clock className="h-3 w-3 mr-1" />
                  Pending Review
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <span>Selfie Verification</span>
                <Badge variant="secondary">
                  <Clock className="h-3 w-3 mr-1" />
                  Pending Review
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <span>Background Check</span>
                <Badge variant="secondary">
                  <Clock className="h-3 w-3 mr-1" />
                  {verification?.background_check_status === 'in_progress' 
                    ? 'In Progress' 
                    : 'Pending'}
                </Badge>
              </div>
            </div>

            {verification?.id_rejection_reason && (
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-destructive">Action Required</h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      {verification.id_rejection_reason}
                    </p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mt-3"
                      onClick={() => setCurrentStep(2)}
                    >
                      Resubmit Documents
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {currentStep === 4 && verification?.verification_status === 'verified' && (
        <Card className="border-green-500/50">
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
                <ShieldCheck className="h-10 w-10 text-green-500" />
              </div>
              <div className="flex items-center justify-center gap-2 mb-2">
                <h3 className="text-xl font-semibold">You're Verified!</h3>
                <VerifiedBadge status="verified" />
              </div>
              <p className="text-muted-foreground max-w-md mx-auto mb-6">
                Congratulations! Your identity has been verified. You now have access
                to exclusive verified-only shifts and priority matching.
              </p>
              
              <div className="grid gap-4 md:grid-cols-3 max-w-lg mx-auto">
                <div className="p-4 rounded-lg bg-muted/50">
                  <p className="text-2xl font-bold text-green-500">+15%</p>
                  <p className="text-sm text-muted-foreground">Higher Match Rate</p>
                </div>
                <div className="p-4 rounded-lg bg-muted/50">
                  <p className="text-2xl font-bold text-green-500">Priority</p>
                  <p className="text-sm text-muted-foreground">Job Access</p>
                </div>
                <div className="p-4 rounded-lg bg-muted/50">
                  <p className="text-2xl font-bold text-green-500">Trust</p>
                  <p className="text-sm text-muted-foreground">Badge Displayed</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <CameraCaptureModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={(file, previewUrl) => {
          setSelfieImage(file);
          setSelfiePreviewUrl(previewUrl);
        }}
      />
    </div>
  );
};
