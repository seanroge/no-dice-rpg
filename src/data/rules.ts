/* Site rules. Each rule carries its own penalty. */

export type Rule = { title: string; detail: string; penalty: string[] };

/** How warnings work, shown once above the rules. */
export const WARNING_EXPLAINED = [
  "A warning does not restrict your account.",
  "Breaking any rule while warned results in a ban lasting the time left on your warning plus the length of the rule you broke. A new warning for that rule starts when the ban ends.",
  "A warning ends when its full time passes without you breaking any rule.",
  "Permanent bans are permanent regardless of current warnings.",
];

export const RULES: Rule[] = [
  {
    title: "No Harassment",
    detail: "Don't insult, attack, or repeatedly target another member.",
    penalty: ["1-week warning."],
  },
  {
    title: "No Hate Speech",
    detail: "Don't attack people based on race, ethnicity, religion, nationality, gender, sexuality, or disability.",
    penalty: ["1-month ban, then a 1-month warning."],
  },
  {
    title: "No Threats",
    detail: "Don't threaten anyone.",
    penalty: ["1-week warning."],
  },
  {
    title: "No Sharing Private Info",
    detail: "Don't post anyone's private information without their consent.",
    penalty: ["Minor or accidental: 1-week ban, then a 1-week warning.", "Major or malicious: permanent ban."],
  },
  {
    title: "No Breaking the Law",
    detail: "Don't post, link to, or arrange anything illegal.",
    penalty: ["Permanent ban. Severe cases may be reported to the authorities."],
  },
  {
    title: "No Plagiarism",
    detail: "Don't repost anyone else's work.",
    penalty: ["The work is removed.", "1-week ban, then a 1-week warning."],
  },
  {
    title: "Stay On Topic",
    detail: "The thread's author has the final say on what is on topic. If they ask you to stop, stop.",
    penalty: ["If you refuse: a 1-week warning, or a 1-week ban followed by a 1-week warning."],
  },
  {
    title: "No Spam",
    detail: "Don't post repeated or unrelated content.",
    penalty: ["1-week warning."],
  },
  {
    title: "No Bots",
    detail: "No automated accounts.",
    penalty: ["Permanent ban."],
  },
  {
    title: "No Duplicate Accounts",
    detail: "Don't use more than one account. Accounts used to evade a ban fall under No Ban Evasion.",
    penalty: ["All accounts belonging to the same person are permanently banned."],
  },
  {
    title: "No Impersonation",
    detail: "Don't pretend to be someone else.",
    penalty: ["Permanent ban, regardless of who was impersonated."],
  },
  {
    title: "No Harmful Links or Files",
    detail: "Don't share malware, phishing, or account-stealing links or files.",
    penalty: ["Permanent ban. Stolen accounts can appeal."],
  },
  {
    title: "No Ban Evasion",
    detail: "Don't use another account while banned.",
    penalty: ["Both accounts are banned for the full length of the original ban, restarted from the day it is found."],
  },
];

export const MOD_MARKS_EXPLAINED =
  "Moderators can mark a thread or post as a duplicate or in the wrong place. A mark is not a penalty. It stays until the author fixes the problem.";
