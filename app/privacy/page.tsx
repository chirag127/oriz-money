import type { Metadata } from 'next';
import { buildMoneyMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMoneyMetadata({
  title: 'Privacy',
  description:
    'How Oriz Money handles your data: calculators run in your browser and nothing you type is uploaded.',
  subpath: '/privacy/',
});

export default function PrivacyPage() {
  return (
    <article className="max-w-3xl space-y-4">
      <h1 className="text-3xl font-bold">Privacy</h1>
      <p>
        Oriz Money is a static website. Every calculator runs in your browser. We have no server that receives
        your salary, tax details, holdings or loans.
      </p>
      <h2 className="text-xl font-semibold">What stays on your device</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          Calculator inputs live in the page and in the address bar after the # sign, so you can share a link.
        </li>
        <li>
          The net worth list is saved only in this browser&apos;s local storage. Export a file to back it up.
        </li>
        <li>Your theme choice and AI settings are stored locally.</li>
      </ul>
      <h2 className="text-xl font-semibold">Optional AI</h2>
      <p>
        Every result has a plain-English explanation built from the computed numbers, with no AI. An optional
        AI follow-up appears only when you press the AI button and accept the consent dialog. Your question
        and the numbers shown are sent to the AI service you pick in AI settings, or answered on your device.
        The net worth tracker has no AI. AI answers only explain numbers and are not advice.
      </p>
      <h2 className="text-xl font-semibold">Ads</h2>
      <p>
        Pages may show Google AdSense ads below the tools, never inside AI answers. You can turn ads off on
        this device in Settings.
      </p>
      <h2 className="text-xl font-semibold">Rates and rules</h2>
      <p>
        Tax slabs and scheme rates are bundled with the site and each page links its official source with the
        date it was checked. Rules change: check the source before you act.
      </p>
    </article>
  );
}
