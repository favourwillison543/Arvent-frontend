import type { Metadata } from "next";

import PageShell, { LegalSection } from "@/components/landing/PageShell";
import { SUPPORT_EMAIL } from "@/components/landing/socialLinks";

export const metadata: Metadata = {
  title: "Terms of use | Arvent",
  description:
    "The plain-language terms for using Arvent to create events, invite guests and check people in.",
};

const updated = "11 December 2026";

export default function TermsPage() {
  return (
    <PageShell
      eyebrow="Terms of use"
      title="The deal, in"
      accent="plain language."
      intro="These are the rules for using Arvent. They're short on purpose — if something here surprises you, write to us and we'll explain it."
    >
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
        Last updated {updated}
      </p>

      <div className="mt-6 space-y-8">
        <LegalSection title="Using Arvent">
          <p>
            You can use Arvent to create events, invite guests, collect RSVPs and
            check people in at the door. You don&apos;t need an account to open an
            invitation or RSVP — only to create and manage an event.
          </p>
          <p>
            You must be old enough to enter a contract where you live. If
            you&apos;re using Arvent for a business or a team, you&apos;re agreeing
            to these terms on its behalf.
          </p>
        </LegalSection>

        <LegalSection title="Your account">
          <p>
            Keep your sign-in details to yourself — anything done from your account
            is treated as done by you. Tell us straight away if you think someone
            else has access.
          </p>
          <p>
            Use a real name for a real event. We may suspend accounts that
            impersonate other people or organizations.
          </p>
        </LegalSection>

        <LegalSection title="Events you create">
          <p>
            Your event is yours. You decide what goes on the invitation, whether
            it&apos;s public or private, how many guests can come and who joins the
            door team.
          </p>
          <p>
            You&apos;re responsible for the event itself — for what happens at the
            venue, for the accuracy of the details you publish, and for any permits
            or permissions it needs.
          </p>
          <p>
            A public event can be found and shared by anyone with the link. If you
            don&apos;t want that, create it as private.
          </p>
        </LegalSection>

        <LegalSection title="Guests and their data">
          <p>
            When you invite guests, you&apos;re the one deciding what their
            responses are used for. Use them to run your event — not to message
            people who never asked to hear from you.
          </p>
          <p>
            Guests can update or withdraw their own response from their invitation
            link at any time.
          </p>
        </LegalSection>

        <LegalSection title="Paid tickets and fees">
          <p>
            Payments are processed by Paystack. To sell tickets you add a payout
            account; Arvent then sets up a Paystack subaccount for it, once, and every
            ticket payment for your events is split through it.
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <span className="font-semibold text-foreground">Your share: 96%</span>{" "}
              of each order&apos;s ticket subtotal, settled by Paystack to your payout
              account on its settlement schedule. Arvent never holds your money.
            </li>
            <li>
              <span className="font-semibold text-foreground">Arvent&apos;s share: 4%</span>{" "}
              of each order&apos;s ticket subtotal, received through Paystack&apos;s
              split payment. Paystack deducts its processing fee from Arvent&apos;s
              portion, so Arvent keeps less than 4%. The fee is never an extra
              deduction from your 96%.
            </li>
            <li>
              <span className="font-semibold text-foreground">Arvent service charge:</span>{" "}
              a separate ₦100 per paid order, paid by the buyer on top of the tickets.
              It is Arvent&apos;s charge, not Paystack&apos;s fee, and not part of the 4%.
              It may not apply to small orders; checkout always shows whether it does
              before anyone pays. It is not part of your proceeds.
            </li>
          </ul>
          <p>
            Refunds are handled manually and may be deducted from future settlements
            according to Paystack&apos;s rules.
          </p>
        </LegalSection>

        <LegalSection title="Plans and add-ons">
          <p>
            Free, Plus and Pro set how many new events you can create each month and
            how many Memories photos each new event holds. Prices are shown on the
            plans page before you pay. Paid plans last one month and don&apos;t renew
            automatically; if you don&apos;t renew, you move back to Free and nothing you
            made is deleted.
          </p>
          <p>
            Extra seats for an event and Memories photo packs are one-off purchases
            for that event only.
          </p>
        </LegalSection>

        <LegalSection title="Photos and moments">
          <p>
            Photos you upload to an event&apos;s moments stay yours. By uploading
            them you give us permission to store them and show them to the people
            with access to that event.
          </p>
          <p>
            Only upload photos you have the right to share. If someone asks you to
            take their photo down, take it down.
          </p>
        </LegalSection>

        <LegalSection title="What we don't allow">
          <p>Don&apos;t use Arvent to:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>create events that are illegal, fraudulent or a scam;</li>
            <li>harass, threaten or impersonate anyone;</li>
            <li>upload malware or try to break, overload or reverse-engineer us;</li>
            <li>scrape guest lists or resell access to other people&apos;s events.</li>
          </ul>
          <p>
            We can remove content or close an account that breaks these rules, and
            we&apos;ll tell you why unless the law says we can&apos;t.
          </p>
        </LegalSection>

        <LegalSection title="Ending your use">
          <p>
            You can stop using Arvent at any time and ask us to close your account.
            We may suspend or close an account that breaks these terms.
          </p>
          <p>
            Closing an account removes your access. Some records — such as a guest
            list an organizer still needs for an upcoming event — may be kept until
            that event passes.
          </p>
        </LegalSection>

        <LegalSection title="Changes, and the boring bits">
          <p>
            We may update these terms as the product changes. If a change matters,
            we&apos;ll tell you before it takes effect.
          </p>
          <p>
            Arvent is provided as it is. We work hard to keep it available and
            correct, but we can&apos;t promise it will never be interrupted or
            wrong, and we&apos;re not liable for losses that flow from that beyond
            what the law requires.
          </p>
        </LegalSection>

        <LegalSection title="Contact">
          <p>
            Questions about these terms:{" "}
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
