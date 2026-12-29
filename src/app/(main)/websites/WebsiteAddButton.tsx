import { Button, useToast } from '@umami/react-zen';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { IconLabel } from '@/components/common/IconLabel';
import { useMessages, useModified, useNavigation } from '@/components/hooks';
import { Plus } from '@/components/icons';
import { DialogButton } from '@/components/input/DialogButton';
import { WebsiteAddForm } from './WebsiteAddForm';

export function WebsiteAddButton({ teamId, onSave }: { teamId: string; onSave?: () => void }) {
  const { t, labels, messages } = useMessages();
  const { toast } = useToast();
  const { touch } = useModified();
  const { renderUrl } = useNavigation();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const handleSave = async (website: { id: string }) => {
    toast(t(messages.saved));
    touch('websites');
    onSave?.();
    setIsOpen(false);
    router.push(renderUrl(`/websites/${website.id}/setup`, false));
  };

  return (
    <>
      <Button onPress={() => setIsOpen(true)} variant="primary">
        <IconLabel icon={<Plus />} label={t(labels.addWebsite)} />
      </Button>
      <DialogButton
        title={t(labels.addWebsite)}
        width="400px"
        isOpen={isOpen}
        onOpenChange={setIsOpen}
      >
        {({ close }) => <WebsiteAddForm teamId={teamId} onSave={handleSave} onClose={close} />}
      </DialogButton>
    </>
  );
}
