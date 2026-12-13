import type { Metadata } from "next";

import PageShell, { LegalSection } from "@/components/landing/PageShell";
import { SUPPORT_EMAIL } from "@/components/landing/socialLinks";

export const metadata: Metadata = {
  title: "Privacy | Arvent",
  description:
    "What Arvent collects, why it collects it, who can see it, and how to get it deleted.",
};

const updated = "11 December 2026";

export default function PrivacyPage() {
  return (
    <PageShell
  
      title="What we know,"
      accent="and why."
      intro="An invitation carries people's names, phone numbers and plans. Here's exactly what we hold and who can see it."
    >
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
        Last updated {updated}
      </p>

      <div className="mt-6 space-y-8">
        <LegalSection title="What we collect">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <span className="font-semibold text-foreground">Account details</span>{" "}
              — your name, email, phone number and password (stored hashed).
            </li>
            <li>
              <span className="font-semibold text-foreground">Event details</span> —
              the name, date, venue, capacity, poster and description you publish.
            </li>
            <li>
              <span className="font-semibold text-foreground">Responses</span> — a
              guest&apos;s name, contact, answer, number of plus-ones and any note
              they leave.
            </li>
            <li>
              <span className="font-semibold text-foreground">Photos</span> — images
              uploaded to an event&apos;s Memories gallery or added to a Moment.
            </li>
            <li>
              <span className="font-semibold text-foreground">Ticket purchases</span> —
              the buyer&apos;s name and email, each ticket holder&apos;s name, what was
              bought and the payment status. We never receive or store card details.
            </li>
            <li>
              <span className="font-semibold text-foreground">Payout details</span> —
              for organizers who sell tickets: the bank, the account name and a masked
              account number (for example ******6789). The full number is held
              encrypted for up to 15 minutes while it&apos;s checked, then deleted. We
              don&apos;t ask for a BVN, NIN or identity documents.
            </li>
            <li>
              <span className="font-semibold text-foreground">Technical</span> —
              basic request logs (time, route, errors) so we can keep the site up, and
              the IP address and device of sign-ins and payout changes, to protect your
              account.
            </li>
          </ul>
        </LegalSection>

        <LegalSection title="Why we use it">
          <p>
            To run your event: publish the invitation, take RSVPs, keep the guest
            list accurate and let the door team check people in. To send the
            messages the product promises — a reminder you asked for, a
            confirmation, an invitation link.
          </p>
          <p>
            We don&apos;t sell your data, and we don&apos;t put guest contacts on a
            mailing list of our own.
          </p>
        </LegalSection>

        <LegalSection title="Who can see what">
          <p>
            An organizer sees the responses to their own event, including guest
            names and the contacts those guests used to reply, because the guest
            list is the point of the product.
          </p>
          <p>
            A guest sees only their own response, and can change or withdraw it from
            their invitation link. A public event and its details can be seen by
            anyone holding the link; a private one can&apos;t be found by browsing.
          </p>
          <p>
            Our service providers process data on our behalf and under contract. We
            don&apos;t hand it to anyone else unless the law requires it.
          </p>
        </LegalSection>

        <LegalSection title="Payments and Paystack">
          <p>
            Paystack is our payment processor. It processes ticket payments, plan and
            add-on purchases, refunds and organizer payouts.
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <span className="font-semibold text-foreground">When someone pays</span>{" "}
              — we send Paystack the buyer&apos;s email, the amount, an order reference
              and the event, so it can take the payment and tell us the result. Card or
              bank details are entered on Paystack&apos;s own checkout; Arvent never
              receives or stores them.
            </li>
            <li>
              <span className="font-semibold text-foreground">When an organizer adds a payout account</span>{" "}
              — we send Paystack the bank and account number to confirm the account
              name, then use those details, with the organizer&apos;s name, email and
              phone number, to create a Paystack subaccount once. Paystack settles the
              organizer&apos;s share of ticket payments to it. We keep only the bank,
              the account name, a masked number and the subaccount code Paystack
              returns.
            </li>
            <li>
              <span className="font-semibold text-foreground">What comes back</span>{" "}
              — Paystack tells us whether a payment succeeded, how it was split and
              its fees. We don&apos;t receive card numbers.
            </li>
          </ul>
          <p>Paystack handles this data under its own privacy policy.</p>
        </LegalSection>

        <LegalSection title="Other providers we use">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <span className="font-semibold text-foreground">Render</span> — hosting
              for our service and its short-lived cache.
            </li>
            <li>
              <span className="font-semibold text-foreground">Email delivery</span> —
              the recipient&apos;s address and the message (confirmations, sign-in
              codes, reminders).
            </li>
            <li>
              <span className="font-semibold text-foreground">Image storage</span> —
              photos and posters you upload.
            </li>
            <li>
              <span className="font-semibold text-foreground">Database hosting</span>{" "}
              — the records described above.
            </li>
          </ul>
        </LegalSection>

        <LegalSection title="Cookies and local storage">
          <p>
            We use the minimum needed to keep you signed in and to remember a
            preference like light or dark appearance. No advertising cookies, no
            third-party trackers following you around the web.
          </p>
        </LegalSection>

        <LegalSection title="How long we keep it">
          <p>
            Event data stays while your account is open so you can reuse and review
            past events. Ask us to delete an event or your account and we remove the
            associated guest responses and photos with it.
          </p>
          <p>
            Some records — such as a guest list for an event that hasn&apos;t
            happened yet, or a log we need for security — may be kept a little
            longer, and then deleted.
          </p>
        </LegalSection>

        <LegalSection title="Your choices">
          <p>
            You can ask to see, correct, export or delete the data we hold about
            you. Organizers can edit or delete their events from the dashboard;
            guests can change their response from their invitation.
          </p>
          <p>
            For anything else, email us at{" "}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="font-semibold text-foreground underline underline-offset-4"
            >
              {SUPPORT_EMAIL}
            </a>{" "}
            from the address on your account and we&apos;ll sort it out.
          </p>
        </LegalSection>

        <LegalSection title="Younger guests">
          <p>
            Arvent isn&apos;t for children. Accounts are for people old enough to
            enter a contract where they live, and we don&apos;t knowingly collect
            data from anyone younger.
          </p>
        </LegalSection>

        <LegalSection title="Changes and contact">
          <p>
            If this policy changes in a way that affects you, we&apos;ll tell you
            before the change takes effect. Questions or requests:{" "}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="font-semibold text-foreground underline underline-offset-4"
            >
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </LegalSection>
      </div>
    </PageShell>
  );
}
