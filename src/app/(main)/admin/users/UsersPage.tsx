'use client';
import { Column, Row } from '@umami/react-zen';
import { PageHeader } from '@/components/common/PageHeader';
import { Panel } from '@/components/common/Panel';
import { useMessages } from '@/components/hooks';
import { InviteButton, OpenInvites } from './Invites';
import { UserAddButton } from './UserAddButton';
import { UsersDataTable } from './UsersDataTable';

export function UsersPage() {
  const { t, labels } = useMessages();

  const handleSave = () => {};

  return (
    <Column gap="6" margin="2">
      <PageHeader title={t(labels.users)}>
        <Row gap="2" wrap="wrap">
          <InviteButton />
          <UserAddButton onSave={handleSave} />
        </Row>
      </PageHeader>
      <OpenInvites />
      <Panel>
        <UsersDataTable />
      </Panel>
    </Column>
  );
}
