import {
  Button,
  Column,
  Form,
  FormButtons,
  FormField,
  FormSubmitButton,
  Heading,
  Row,
  Text,
  TextField,
} from '@umami/react-zen';
import { useState } from 'react';
import { Panel } from '@/components/common/Panel';
import { useApi } from '@/components/hooks';
import { Plus } from '@/components/icons';
import { DialogButton } from '@/components/input/DialogButton';

interface Invite {
  id: string;
  note: string;
  expiresAt: string;
}

const QUERY_KEY = ['invites'];

function InviteForm({ onCreate, onClose }: { onCreate: () => void; onClose: () => void }) {
  const { post, useMutation } = useApi();
  const [link, setLink] = useState('');
  const { mutateAsync, error } = useMutation<{ token: string }, Error, { note: string }>({
    mutationFn: data => post('/invites', data),
  });

  const handleSubmit = async (data: any) => {
    const { token } = await mutateAsync(data);

    setLink(`${window.location.origin}${process.env.basePath || ''}/invite#${token}`);
    onCreate();
  };

  if (link) {
    return (
      <Column gap="4">
        <Text>
          Send this link to one person. It works once, for 7 days, and is not shown again.
        </Text>
        <TextField value={link} isReadOnly allowCopy aria-label="Invite link" />
        <Row justifyContent="flex-end">
          <Button onPress={onClose}>Done</Button>
        </Row>
      </Column>
    );
  }

  return (
    <Form onSubmit={handleSubmit} error={error?.message}>
      <FormField label="Who is it for?" name="note" rules={{ required: 'Enter a name' }}>
        <TextField autoComplete="off" autoFocus />
      </FormField>
      <FormButtons>
        <Button onPress={onClose}>Cancel</Button>
        <FormSubmitButton variant="primary" isDisabled={false}>
          Create link
        </FormSubmitButton>
      </FormButtons>
    </Form>
  );
}

export function InviteButton() {
  const { refetch } = useInvites();

  return (
    <DialogButton icon={<Plus />} label="Invite someone" width="480px">
      {({ close }) => <InviteForm onCreate={refetch} onClose={close} />}
    </DialogButton>
  );
}

function useInvites() {
  const { get, useQuery } = useApi();

  return useQuery<Invite[]>({ queryKey: QUERY_KEY, queryFn: () => get('/invites') });
}

export function OpenInvites() {
  const { del, useMutation } = useApi();
  const { data, refetch } = useInvites();
  const { mutate, isPending } = useMutation({
    mutationFn: (id: string) => del(`/invites/${id}`),
    onSuccess: () => refetch(),
  });

  if (!data?.length) {
    return null;
  }

  return (
    <Panel>
      <Heading size="base">Unused invites</Heading>
      {data.map(({ id, note, expiresAt }) => (
        <Row key={id} alignItems="center" justifyContent="space-between" gap="4">
          <Text>
            {note}, expires {new Date(expiresAt).toLocaleDateString()}
          </Text>
          <Button
            size="sm"
            isDisabled={isPending}
            onPress={() => mutate(id)}
            aria-label={`Cancel invite for ${note}`}
          >
            Cancel
          </Button>
        </Row>
      ))}
    </Panel>
  );
}
