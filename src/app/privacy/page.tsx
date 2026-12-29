import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { APP_NAME, CONTACT_URL } from '@/lib/brand';
import { getHostedLimits, isHosted } from '@/lib/hosted';
import styles from './Legal.module.css';

export const dynamic = 'force-dynamic';

export default function () {
  // These pages describe the shared copy. Anyone running their own needs their own policy.
  if (!isHosted()) {
    notFound();
  }

  return (
    <main className={styles.page}>
      <h1>Privacy</h1>
      <p>Last updated 29 December 2026.</p>
      <p>
        {APP_NAME} counts visits to websites whose owners have added it. It is a small test run by
        one developer.
      </p>

      <h2>If you visited a website that uses {APP_NAME}</h2>
      <p>For each visit we store:</p>
      <ul>
        <li>the page address and title, and the page or website you came from</li>
        <li>the time, and how quickly the page loaded if the website turned that on</li>
        <li>your browser, operating system, device type, screen size and language</li>
        <li>your country, region and city, worked out from your IP address</li>
        <li>any named actions the website’s owner chose to record, such as “signed up”</li>
      </ul>
      <p>
        We do not set cookies or follow you between websites. We use your IP address to work out
        your location and to make a scrambled ID that groups your page views together. The ID
        changes every month. We do not save the IP address with your visit.
      </p>

      <h2>If you have an account</h2>
      <p>
        We store your username, a scrambled version of your password, and what you add, such as
        websites and notes. We briefly keep the IP address used to sign in, to block repeated
        password guesses. Your browser stores a sign-in token and your display settings.
      </p>

      <h2>Ask and AI</h2>
      <p>
        Ask works only for people who add their own key for an AI service: Google Gemini, OpenAI or
        OpenRouter. When they ask a question, the question and the website’s totals, page names,
        referrers and notes are sent to that service, under its terms. Free plans may use them to
        improve their products. We do not send individual visitors’ records. Keys are stored
        encrypted, and are deleted when you remove them or your account is deleted.
      </p>

      <h2>Where data is kept, and for how long</h2>
      <p>
        The app runs on Vercel and the database is hosted by Neon. Visits are deleted automatically
        after {getHostedLimits().retentionDays} days. Deleting a website in its settings deletes its
        visits straight away. We do not sell data.
      </p>

      <h2>Questions and deletion</h2>
      <p>
        To have your account deleted, or to ask anything else, <a href={CONTACT_URL}>contact us</a>.
        That page is public, so do not post private details there.
      </p>
    </main>
  );
}

export const metadata: Metadata = {
  title: 'Privacy',
};
