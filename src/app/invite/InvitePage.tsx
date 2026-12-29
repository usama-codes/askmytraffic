'use client';
import {
  Column,
  Form,
  FormButtons,
  FormField,
  FormSubmitButton,
  Heading,
  Icon,
  PasswordField,
  Text,
  TextField,
} from '@umami/react-zen';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApi } from '@/components/hooks';
import { Logo } from '@/components/svg';
import { APP_NAME } from '@/lib/brand';
import { setClientAuthToken } from '@/lib/client';
import { setUser } from '@/store/app';

/** The invite is read from after the # in the link, so it never appears in server logs. */
export function InvitePage() {
  const router = useRouter();
  const { post, useMutation } = useApi();
  const { mutateAsync, error } = useMutation<any, Error, { username: string; password: string }>({
    mutationFn: async ({ username, password }) => {
      const token = window.location.hash.slice(1);

      if (!token) {
        throw new Error('This link is incomplete. Copy the whole invite link and try again.');
      }

      await post('/invites/accept', { token, username, password });

      return post('/auth/login', { username: username.trim(), password });
    },
  });

  const handleSubmit = async (data: any) => {
    const { token, user } = await mutateAsync(data);

    setClientAuthToken(token);
    setUser(user);
    router.replace('/websites');
  };

  return (
    <Column alignItems="center" gap="6" padding="4" style={{ paddingTop: '12vh' }}>
      <Icon size="lg">
        <Logo />
      </Icon>
      <Heading>Join {APP_NAME}</Heading>
      <Text color="muted">Choose a username and password to create your account.</Text>
      <Form
        onSubmit={handleSubmit}
        error={error?.message}
        defaultValues={{ username: '', password: '' }}
        style={{ width: 'min(340px, 100%)' }}
      >
        <FormField
          label="Username"
          name="username"
          rules={{
            required: 'Enter a username',
            minLength: { value: 3, message: 'Use at least 3 characters' },
          }}
        >
          <TextField autoComplete="username" autoFocus />
        </FormField>
        <FormField
          label="Password"
          name="password"
          rules={{
            required: 'Enter a password',
            minLength: { value: 8, message: 'Use at least 8 characters' },
          }}
        >
          <PasswordField autoComplete="new-password" />
        </FormField>
        <Text size="sm" color="muted">
          There is no password reset by email yet, so save your password somewhere safe. By joining
          you agree to the <Link href="/terms">terms</Link> and{' '}
          <Link href="/privacy">privacy policy</Link>.
        </Text>
        <FormButtons>
          <FormSubmitButton variant="primary" style={{ flex: 1 }} isDisabled={false}>
            Create account
          </FormSubmitButton>
        </FormButtons>
      </Form>
    </Column>
  );
}
