import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useTournamentBulkOperations } from '@/hooks/useTournamentBulkOperations';
import { Copy, Mail, Trash2 } from 'lucide-react';

interface TournamentBulkActionsProps {
  tournaments: any[];
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
}

const TournamentBulkActions = ({
  tournaments,
  selectedIds,
  onSelectionChange,
}: TournamentBulkActionsProps) => {
  const { bulkDelete, bulkEmailParticipants } = useTournamentBulkOperations();
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);

  const handleSelectAll = () => {
    if (selectedIds.length === tournaments.length) {
      onSelectionChange([]);
    } else {
      onSelectionChange(tournaments.map(t => t.id));
    }
  };

  const handleDelete = () => {
    if (confirm(`Delete ${selectedIds.length} tournaments?`)) {
      bulkDelete.mutate(selectedIds);
      onSelectionChange([]);
    }
  };

  const handleSendEmails = () => {
    bulkEmailParticipants.mutate({
      tournamentIds: selectedIds,
      subject: emailSubject,
      message: emailMessage,
    });
    setEmailDialogOpen(false);
    setEmailSubject('');
    setEmailMessage('');
  };

  if (tournaments.length === 0) return null;

  return (
    <div className="flex items-center gap-4 mb-4 p-4 bg-muted rounded-lg">
      <Checkbox
        checked={selectedIds.length === tournaments.length}
        onCheckedChange={handleSelectAll}
      />
      <span className="text-sm font-medium">
        {selectedIds.length > 0
          ? `${selectedIds.length} selected`
          : 'Select all'}
      </span>

      {selectedIds.length > 0 && (
        <div className="flex gap-2 ml-auto">
          <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Mail className="h-4 w-4 mr-2" />
                Email Participants
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Send Bulk Email</DialogTitle>
                <DialogDescription>
                  Send an email to all participants in the selected tournaments.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="subject">Subject</Label>
                  <Input
                    id="subject"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder="Important Tournament Update"
                  />
                </div>
                <div>
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    value={emailMessage}
                    onChange={(e) => setEmailMessage(e.target.value)}
                    placeholder="Your message here..."
                    rows={5}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleSendEmails} disabled={!emailSubject || !emailMessage}>
                  Send Emails
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button variant="destructive" size="sm" onClick={handleDelete}>
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Selected
          </Button>
        </div>
      )}
    </div>
  );
};

export default TournamentBulkActions;
