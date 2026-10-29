export type SourceCategory =
  | 'k12-news'
  | 'higher-ed-news'
  | 'ed-tech'
  | 'policy-research'
  | 'university'
  | 'teaching-practice'
  | 'practitioner';

export interface FeedSource {
  name: string;
  feedUrl: string;
  category: SourceCategory;
  // General-education feeds where under 40% of recent items mention AI; ingest keeps only AI-related items.
  aiFilter: boolean;
}

export const sources: FeedSource[] = [
  { name: "EdSurge", feedUrl: "https://www.edsurge.com/articles_rss", category: 'ed-tech', aiFilter: false },
  { name: "The 74", feedUrl: "https://www.the74million.org/feed/", category: 'k12-news', aiFilter: true },
  { name: "The Hechinger Report", feedUrl: "https://hechingerreport.org/feed/", category: 'k12-news', aiFilter: true },
  { name: "Chalkbeat", feedUrl: "https://www.chalkbeat.org/arc/outboundfeeds/rss/", category: 'k12-news', aiFilter: true },
  { name: "K-12 Dive", feedUrl: "https://www.k12dive.com/feeds/news/", category: 'k12-news', aiFilter: true },
  { name: "eSchool News", feedUrl: "https://www.eschoolnews.com/feed/", category: 'k12-news', aiFilter: true },
  { name: "Education Next", feedUrl: "https://www.educationnext.org/feed/", category: 'policy-research', aiFilter: true },
  { name: "Education Week", feedUrl: "https://www.edweek.org/index.rss", category: 'k12-news', aiFilter: true },
  { name: "Center on Reinventing Public Education", feedUrl: "https://crpe.org/feed/", category: 'policy-research', aiFilter: true },
  { name: "Harvard Gazette", feedUrl: "https://news.harvard.edu/gazette/feed/", category: 'university', aiFilter: true },
  { name: "Inside Higher Ed", feedUrl: "https://www.insidehighered.com/rss.xml", category: 'higher-ed-news', aiFilter: true },
  { name: "Higher Ed Dive", feedUrl: "https://www.highereddive.com/feeds/news/", category: 'higher-ed-news', aiFilter: true },
  { name: "Campus Technology", feedUrl: "https://campustechnology.com/rss-feeds/all-articles.aspx", category: 'ed-tech', aiFilter: false },
  { name: "EdTech Magazine (Higher Ed)", feedUrl: "https://edtechmagazine.com/higher/rss.xml", category: 'ed-tech', aiFilter: true },
  { name: "eCampus News", feedUrl: "https://www.ecampusnews.com/feed/", category: 'higher-ed-news', aiFilter: true },
  { name: "Faculty Focus", feedUrl: "https://www.facultyfocus.com/feed/", category: 'teaching-practice', aiFilter: true },
  { name: "WCET", feedUrl: "https://wcet.wiche.edu/feed/", category: 'policy-research', aiFilter: true },
  { name: "MIT News: Education", feedUrl: "https://news.mit.edu/rss/topic/education", category: 'university', aiFilter: true },
  { name: "Tech & Learning", feedUrl: "https://www.techlearning.com/feeds.xml", category: 'ed-tech', aiFilter: false },
  { name: "EdTech Magazine (K-12)", feedUrl: "https://edtechmagazine.com/k12/rss.xml", category: 'ed-tech', aiFilter: true },
  { name: "Class Central", feedUrl: "https://www.classcentral.com/report/feed/", category: 'ed-tech', aiFilter: false },
  { name: "Google for Education", feedUrl: "https://blog.google/outreach-initiatives/education/rss/", category: 'ed-tech', aiFilter: false },
  { name: "Khan Academy Blog", feedUrl: "https://blog.khanacademy.org/feed/", category: 'ed-tech', aiFilter: true },
  { name: "One Useful Thing", feedUrl: "https://www.oneusefulthing.org/feed", category: 'practitioner', aiFilter: false },
  { name: "Rhetorica (Marc Watkins)", feedUrl: "https://marcwatkins.substack.com/feed", category: 'practitioner', aiFilter: false },
  { name: "Educating AI (Nick Potkalitsky)", feedUrl: "https://nickpotkalitsky.substack.com/feed", category: 'practitioner', aiFilter: false },
  { name: "Leon Furze", feedUrl: "https://leonfurze.com/feed/", category: 'practitioner', aiFilter: false },
  { name: "Control Alt Achieve", feedUrl: "https://www.controlaltachieve.com/feeds/posts/default", category: 'teaching-practice', aiFilter: false },
  { name: "Shake Up Learning", feedUrl: "https://shakeuplearning.com/feed/", category: 'teaching-practice', aiFilter: false },
  { name: "Bryan Alexander", feedUrl: "https://bryanalexander.org/feed/", category: 'practitioner', aiFilter: true },
];
