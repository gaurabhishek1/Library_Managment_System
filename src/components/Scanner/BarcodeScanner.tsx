import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Camera, X, Keyboard } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface BarcodeScannerProps {
  onScan: (barcode: string) => void;
  onClose?: () => void;
}

const BarcodeScanner = ({ onScan, onClose }: BarcodeScannerProps) => {
  const { toast } = useToast();
  const [mode, setMode] = useState<"camera" | "manual">("manual");
  const [manualInput, setManualInput] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setIsScanning(true);
        toast({ title: "Camera started", description: "Point at barcode to scan" });
      }
    } catch (error) {
      console.error("Camera error:", error);
      toast({
        title: "Camera Error",
        description: "Could not access camera. Please use manual entry.",
        variant: "destructive",
      });
      setMode("manual");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsScanning(false);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualInput.trim()) {
      onScan(manualInput.trim());
      setManualInput("");
    }
  };

  const switchMode = (newMode: "camera" | "manual") => {
    if (newMode === "camera" && mode !== "camera") {
      startCamera();
    } else if (newMode === "manual" && mode === "camera") {
      stopCamera();
    }
    setMode(newMode);
  };

  return (
    <Card className="card-elevated p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold text-lg">Scan Barcode</h3>
        {onClose && (
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Mode Toggle */}
      <div className="flex gap-2 mb-4">
        <Button
          variant={mode === "manual" ? "default" : "outline"}
          onClick={() => switchMode("manual")}
          className="flex-1"
        >
          <Keyboard className="h-4 w-4 mr-2" />
          Manual Entry
        </Button>
        <Button
          variant={mode === "camera" ? "default" : "outline"}
          onClick={() => switchMode("camera")}
          className="flex-1"
        >
          <Camera className="h-4 w-4 mr-2" />
          Camera Scan
        </Button>
      </div>

      {/* Manual Input */}
      {mode === "manual" && (
        <form onSubmit={handleManualSubmit} className="space-y-4">
          <div>
            <Input
              placeholder="Enter barcode number..."
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              autoFocus
              className="text-lg"
            />
          </div>
          <Button type="submit" className="w-full btn-hero text-white">
            Submit Barcode
          </Button>
        </form>
      )}

      {/* Camera Scanner */}
      {mode === "camera" && (
        <div className="space-y-4">
          <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            {!isScanning && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Button onClick={startCamera} className="btn-hero text-white">
                  <Camera className="h-4 w-4 mr-2" />
                  Start Camera
                </Button>
              </div>
            )}
            {isScanning && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-64 h-40 border-4 border-primary rounded-lg">
                  <div className="absolute inset-x-0 top-1/2 h-1 bg-primary animate-pulse"></div>
                </div>
              </div>
            )}
          </div>
          <p className="text-sm text-muted-foreground text-center">
            Note: Barcode scanning requires a library with barcode detection. 
            Currently showing camera preview only. Use manual entry for now.
          </p>
        </div>
      )}
    </Card>
  );
};

export default BarcodeScanner;
