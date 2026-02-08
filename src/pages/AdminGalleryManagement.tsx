import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ArrowLeft, Upload, Trash2, Image as ImageIcon } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LoadingSpinner } from "@/components/LoadingSpinner";

const AdminGalleryManagement = () => {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [selectedTournament, setSelectedTournament] = useState<string>("");
  const [uploading, setUploading] = useState(false);

  const { data: photos, isLoading: photosLoading } = useQuery({
    queryKey: ["gallery-photos-admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tournament_photos")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: isAdmin,
  });

  const { data: tournaments } = useQuery({
    queryKey: ["tournaments-for-gallery"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tournaments")
        .select("id, name, date")
        .order("date", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: isAdmin,
  });

  const deleteMutation = useMutation({
    mutationFn: async (photo: any) => {
      // Delete from storage
      const path = photo.photo_url.split("/").pop();
      const { error: storageError } = await supabase.storage
        .from("tournament-photos")
        .remove([path]);

      if (storageError) throw storageError;

      // Delete from database
      const { error: dbError } = await supabase
        .from("tournament_photos")
        .delete()
        .eq("id", photo.id);

      if (dbError) throw dbError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gallery-photos-admin"] });
      toast.success("Photo deleted successfully");
    },
    onError: () => {
      toast.error("Failed to delete photo");
    },
  });

  if (authLoading || photosLoading) {
    return <LoadingSpinner />;
  }

  if (!isAdmin) {
    navigate("/");
    return null;
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !user) {
      toast.error("Please select a file");
      return;
    }

    setUploading(true);

    try {
      const fileExt = selectedFile.name.split(".").pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = fileName;

      const { error: uploadError } = await supabase.storage
        .from("tournament-photos")
        .upload(filePath, selectedFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("tournament-photos")
        .getPublicUrl(filePath);

      const { error: dbError } = await supabase
        .from("tournament_photos")
        .insert({
          tournament_id: selectedTournament || null,
          photo_url: publicUrl,
          caption: caption || null,
          uploaded_by: user.id,
        });

      if (dbError) throw dbError;

      toast.success("Photo uploaded successfully");
      setSelectedFile(null);
      setCaption("");
      setSelectedTournament("");
      queryClient.invalidateQueries({ queryKey: ["gallery-photos-admin"] });
      queryClient.invalidateQueries({ queryKey: ["gallery-photos"] });
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload photo");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-20 px-4">
      <div className="container mx-auto max-w-7xl">
        <Button
          variant="outline"
          onClick={() => navigate("/admin/dashboard")}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <h1 className="text-5xl font-bold text-center mb-4 text-glow">
          Gallery Management
        </h1>
        <p className="text-center text-muted-foreground mb-8">
          Upload and manage tournament photos
        </p>

        <Card className="mb-8 card-hover">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Upload New Photo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="photo">Photo</Label>
              <Input
                id="photo"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                disabled={uploading}
              />
            </div>

            <div>
              <Label htmlFor="tournament">Tournament (Optional)</Label>
              <Select value={selectedTournament} onValueChange={setSelectedTournament}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a tournament" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">No tournament</SelectItem>
                  {tournaments?.map((tournament) => (
                    <SelectItem key={tournament.id} value={tournament.id}>
                      {tournament.name} - {new Date(tournament.date).toLocaleDateString()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="caption">Caption (Optional)</Label>
              <Textarea
                id="caption"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Add a caption for this photo..."
                disabled={uploading}
              />
            </div>

            <Button
              onClick={handleUpload}
              disabled={!selectedFile || uploading}
              className="w-full"
            >
              {uploading ? "Uploading..." : "Upload Photo"}
            </Button>
          </CardContent>
        </Card>

        <h2 className="text-2xl font-bold mb-4">Current Gallery Photos</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {photos?.map((photo) => (
            <Card key={photo.id} className="overflow-hidden card-hover animate-fade-in">
              <div className="aspect-square relative group">
                <img
                  src={photo.photo_url}
                  alt={photo.caption || "Gallery photo"}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => deleteMutation.mutate(photo)}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Delete
                  </Button>
                </div>
              </div>
              {photo.caption && (
                <CardContent className="pt-4">
                  <p className="text-sm text-muted-foreground">{photo.caption}</p>
                </CardContent>
              )}
            </Card>
          ))}

          {photos?.length === 0 && (
            <Card className="col-span-full">
              <CardContent className="text-center py-12">
                <ImageIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No photos uploaded yet</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminGalleryManagement;
