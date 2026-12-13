import LegalPage, { Section } from "@/components/LegalPage";
import { legal } from "@/lib/legal";

export const metadata = { title: "Terms of Use | GlobalTechMedia" };

const sections: Section[] = [
  {
    title: "Using GlobalTechMedia",
    paragraphs: [
      "GlobalTechMedia is a technology-focused network. By creating an account you agree to these terms and to our Privacy Policy. You must be at least " + legal.minimumAge + " years old. Keep your password private and give accurate information about yourself.",
    ],
  },
  {
    title: "What is allowed",
    paragraphs: [
      "Keep content focused on technology, learning, projects and genuine opportunities. Be respectful and helpful.",
    ],
  },
  {
    title: "What is not allowed",
    paragraphs: [
      "Harassment, hate, threats or sexual content. Spam, scams and misleading posts. Fake companies, fake jobs, internships or competitions, and any attempt to collect money or private information from members under false pretences. Sharing other people's private information. Illegal content or activity. Trying to break, overload or bypass the security of the site.",
    ],
  },
  {
    title: "Your content",
    paragraphs: [
      "You own the content you post. You give GlobalTechMedia permission to store and display it on the platform so the service can work. Only post content you have the right to share.",
    ],
  },
  {
    title: "Companies, jobs, events and challenges",
    paragraphs: [
      "Companies and organizers are responsible for what they publish. A verified badge means we checked basic details, not that we guarantee the opportunity. Taking part in a challenge or applying for a job does not guarantee a reply, a reward or employment. Always check an opportunity yourself and never pay money to apply.",
    ],
  },
  {
    title: "Learning content and the AI Learning Assistant",
    paragraphs: [
      "Roadmaps and AI answers are for learning only. They can contain mistakes and are not professional advice, a certificate or a guarantee of results. Check important details in official documentation.",
    ],
  },
  {
    title: "Moderation",
    paragraphs: [
      "Members can report content and messages. We may remove content, suspend accounts or close accounts that break these terms. Administrators may read a reported conversation to review the report.",
    ],
  },
  {
    title: "Our responsibility",
    paragraphs: [
      "We work to keep the service running and safe, but it is provided as it is, without guarantees. To the extent the law allows, GlobalTechMedia is not responsible for losses from using the service or from what members post.",
    ],
  },
  {
    title: "Changes and contact",
    paragraphs: [
      "We may update these terms and will tell members about important changes. Questions can be sent to " + legal.contactEmail + ". These terms are governed by: " + legal.governingLaw + ".",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      intro="These terms are the rules for using GlobalTechMedia. Please read them before creating an account."
      sections={sections}
    />
  );
}