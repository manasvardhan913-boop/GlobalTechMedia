import LegalPage, { Section } from "@/components/LegalPage";
import { legal } from "@/lib/legal";

export const metadata = { title: "Privacy Policy | GlobalTechMedia" };

const sections: Section[] = [
  {
    title: "Who we are",
    paragraphs: [
      "GlobalTechMedia is a technology-focused network that connects students, developers, companies, colleges and mentors. For privacy questions, contact us at " + legal.contactEmail + ".",
    ],
  },
  {
    title: "What we collect",
    paragraphs: [
      "Account information: your email address, your password (stored securely by our login provider, never in readable form), your name, username and account type.",
      "Profile information you choose to add, such as a bio and a profile photo.",
      "Content you create: posts, comments, discussions and replies, projects, company pages and updates, event, job and challenge listings, applications, submissions and messages.",
      "Activity: likes, saved items, event registrations, learning progress, reports you send and notifications.",
      "Technical data needed to run the site, such as a login session stored in your browser.",
    ],
  },
  {
    title: "How we use it",
    paragraphs: [
      "We use your information to run the platform, show your content to other members, send you notifications inside the site, keep the community safe, and review reports of rule-breaking. We do not sell your personal information.",
    ],
  },
  {
    title: "Who can see what",
    paragraphs: [
      "Your name, username, photo and the content you post are visible to other logged-in members. So are the profile details you choose to add: a headline, skills, education level and institution, and links such as GitHub, LinkedIn or a portfolio. Your email address is not shown to other members.",
      "Profile photo files are publicly reachable by anyone who has the file's web address. Photos you attach to Tech Feed posts and to projects are handled the same way. Videos are embedded from YouTube and load only when you click play; YouTube may then collect data under its own policy.",
      "Messages are visible only to the people in the conversation. If a conversation is reported, an administrator may read it to review the report, and that access is recorded in an audit log.",
      "If you apply to a job or submit to a challenge, the company that posted it can see your name and what you submitted.",
      "College membership: if a student chooses to join a college, that college's representative can see the student's name, username and photo on its member list, and the student's posts, projects and challenge registrations count in the college's group totals. The representative does not see emails or messages. A student can leave at any time.",
      "Mentor profiles (headline, expertise, experience and availability) are visible to other logged-in members. A mentorship request, including the short message you write, is visible only to you and the mentor you send it to. Mentors describe themselves and are not verified by us.",
      "The list of who you follow and who follows you is visible only to you and to the other person. Follower and following counts on a profile are visible to other members.",
    ],
  },
  {
    title: "Service providers",
    paragraphs: [
      "We use Supabase for our database, login and file storage, and Vercel to host the website.",
      "If you use the AI Learning Assistant, the questions you type are sent to Google's Gemini service to produce an answer. Do not enter passwords or private information.",
    ],
  },
  {
    title: "Keeping and deleting your data",
    paragraphs: [
      "We keep your information until you delete your account. You can download your data or delete your account at any time from Settings. Deleting your account removes your profile, your content, the messages you sent and any company page you created. Copies held by our providers may take some time to be fully removed.",
    ],
  },
  {
    title: "Your rights",
    paragraphs: [
      "You can see and correct your information on your Profile page, download it and delete it from Settings, and contact us at " + legal.contactEmail + " for any other request. Depending on where you live, you may have additional rights under local law.",
    ],
  },
  {
    title: "Age and young members",
    paragraphs: [
      "You must be at least " + legal.minimumAge + " years old to create an account. We offer message requests, blocking and reporting to help members stay safe. If we learn that someone below the minimum age has an account, we may remove it.",
    ],
  },
  {
    title: "Security",
    paragraphs: [
      "We use access controls in our database and encrypted connections. No system is perfectly secure, so please use a strong password and never share it.",
    ],
  },
  {
    title: "Changes to this policy",
    paragraphs: ["We may update this policy. When we make important changes, we will tell members on the site."],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="This policy explains what information GlobalTechMedia collects, why, and the choices you have."
      sections={sections}
    />
  );
}