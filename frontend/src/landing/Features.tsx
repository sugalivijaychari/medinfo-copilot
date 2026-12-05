// Section: what the workspace behind the chat holds, each part shown by a small picture of its screen.
import { AudienceIllustration } from "./illustrations/AudienceIllustration";
import { AuditIllustration } from "./illustrations/AuditIllustration";
import { CriteriaIllustration } from "./illustrations/CriteriaIllustration";
import { LibraryIllustration } from "./illustrations/LibraryIllustration";
import { QueueIllustration } from "./illustrations/QueueIllustration";
import { FeatureCard } from "./FeatureCard";
import { Section } from "./Section";
import { SectionHeading } from "./SectionHeading";

export function Features() {
  return (
    <Section id="features" surface="paper">
      <SectionHeading
        id="features-title"
        kicker="Inside the workspace"
        title="One workspace for answers, cases and the record"
        text="Behind the chat sits what a Medical Information team works from: a queue of cases for people, the record of every turn, and the labels themselves."
      />
      <ul className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        <FeatureCard
          wide
          icon="inbox"
          title="Review queue"
          text="Adverse events, Medical Information requests and quality complaints wait in one queue. A reviewer starts each case, then submits or closes it. Submitting to Drug Safety is simulated in this demonstration."
        >
          <QueueIllustration />
        </FeatureCard>
        <FeatureCard
          icon="clipboard"
          title="Adverse event intake"
          text="Each report is checked for the four details a valid case needs. Whatever is missing is asked for, and a serious report is flagged as a candidate for expedited reporting."
        >
          <CriteriaIllustration />
        </FeatureCard>
        <FeatureCard
          icon="list"
          title="Audit trail"
          text="Open any turn to see why it was classified as it was, which passages were retrieved and the exact text each citation quotes."
        >
          <AuditIllustration />
        </FeatureCard>
        <FeatureCard
          icon="people"
          title="Two audiences"
          text="Healthcare professionals get clinical language and exact figures. Patients and caregivers get plain language, with Medication Guide wording first."
        >
          <AudienceIllustration />
        </FeatureCard>
        <FeatureCard
          icon="book"
          title="Label library"
          text="Each label PDF is split along its numbered sections, so every citation names its section and opens on its page."
        >
          <LibraryIllustration />
        </FeatureCard>
      </ul>
    </Section>
  );
}
