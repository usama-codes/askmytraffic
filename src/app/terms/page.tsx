import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { APP_NAME, CONTACT_URL } from '@/lib/brand';
import { getHostedLimits, isHosted } from '@/lib/hosted';
import styles from '../privacy/Legal.module.css';

export const dynamic = 'force-dynamic';

export default function () {
  if (!isHosted()) {
    notFound();
  }

  const { websites, dailyEvents, retentionDays } = getHostedLimits();

  return (
    <main className={styles.page}>
      <h1>Terms</h1>
      <p>Last updated 29 December 2026.</p>
      <p>{APP_NAME} is a free test. By creating an account you agree to the following.</p>

      <h2>What to expect</h2>
      <ul>
        <li>
          It may be slow, go offline, lose data or shut down. Do not rely on it as your only record.
        </li>
        <li>
          You can add up to {websites} websites. Each can record {dailyEvents.toLocaleString('en')}{' '}
          page views and events a day; anything above that is not counted.
        </li>
        <li>Visits are deleted after {retentionDays} days.</li>
        <li>AI answers can be wrong. Check them against the numbers shown.</li>
      </ul>

      <h2>What we ask of you</h2>
      <ul>
        <li>Only add websites you own or have permission to track.</li>
        <li>
          Tell your visitors that you use analytics, and follow the privacy laws that apply to you.
        </li>
        <li>Do not send names, email addresses, health details or other sensitive information.</li>
        <li>Do not try to break the service or see other people’s data.</li>
      </ul>
      <p>We may remove an account that does not follow these terms.</p>

      <h2>Your data</h2>
      <p>
        Your data stays yours. See the <a href="/privacy">privacy policy</a> for how it is handled.
      </p>

      <h2>No warranty</h2>
      <p>
        The service is provided as it is, without any guarantee, as far as the law allows. For
        questions, <a href={CONTACT_URL}>contact us</a>.
      </p>
    </main>
  );
}

export const metadata: Metadata = {
  title: 'Terms',
};
