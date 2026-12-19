import { Stats, shortDate } from "./wrapped";

export const quips = {
  total(s: Stats) {
    const n = s.totalCommits;
    if (n >= 2000) return "That's not a hobby. That's a second job.";
    if (n >= 1000) return "Your keyboard would like a word.";
    if (n >= 365) return "More than one a day. The green squares are thriving.";
    if (n >= 100) return "Quality over quantity. Probably.";
    return "Every legend starts with git init.";
  },
  calendar(s: Stats) {
    if (s.bestDay && s.bestDay.commits >= 30) return `${shortDate(s.bestDay.date)}: what happened? Who hurt you?`;
    const share = s.activeDays / Math.max(1, s.calendarData.length);
    if (share > 0.8) return "Greener than a golf course. Grass: untouched.";
    if (share > 0.5) return "More green than grey. Your graph is doing great.";
    return "A few quiet weeks. We don't judge. The graph does.";
  },
  streak(s: Stats) {
    const d = s.longestStreak;
    if (d >= 100) return "Genuine question: do you sleep?";
    if (d >= 30) return "Not even one weekend off. Respect.";
    if (d >= 7) return "A whole week without missing a day. Habit: forming.";
    return "Short and sweet, like a hotfix.";
  },
  weekday(s: Stats) {
    const day = s.mostActiveDay.name;
    if (day === "Saturday" || day === "Sunday") return "Weekends are for shipping, apparently.";
    if (day === "Friday") return "Pushing on a Friday. Brave. Very brave.";
    if (day === "Monday") return "Monday motivation is real for you, and only you.";
    return "Peak midweek energy. Very responsible of you.";
  },
  month(s: Stats) {
    const m = s.mostActiveMonth.name;
    if (m === "December") return "Holiday break? Never heard of her.";
    if (m === "January") return "New year, new repos.";
    if (m === "June" || m === "July" || m === "August") return "Hot code summer.";
    if (m === "October") return "Spooky season, scary commits.";
    return `${m} really had you in a chokehold.`;
  },
  languages(s: Stats) {
    const top = (s.topLanguages[0] || "").toLowerCase();
    const lines: Record<string, string> = {
      typescript: "You like your types strict and your errors red.",
      javascript: "undefined is not a function, and yet here you are.",
      python: "Indentation: immaculate.",
      "c++": "You manage your own memory. And your own pain.",
      c: "You manage your own memory. And your own pain.",
      rust: "The borrow checker is your therapist now.",
      java: "AbstractSingletonProxyFactoryBean energy.",
      go: "if err != nil, you'll be fine.",
      swift: "Somewhere, Tim Cook smiled.",
      html: "Centering divs like a professional.",
      css: "Centering divs like a professional.",
      shell: "You talk to computers in their native tongue.",
      kotlin: "Java, but make it fashion.",
      "c#": "Semicolons and Visual Studio. A classic.",
      dart: "Flutter by name, flutter by nature.",
    };
    return lines[top] || (top ? `${s.topLanguages[0]} gang, rise up.` : "A mystery language. Very mysterious.");
  },
  stars(s: Stats) {
    const n = s.starsEarned;
    if (n === 0) return "Zero stars. You're just ahead of your time.";
    if (n < 10) return "A small but very loyal fan club.";
    if (n < 100) return "Your repos have a following.";
    return "Okay, influencer.";
  },
  type(s: Stats) {
    if (s.longestStreak >= 60) return "The Unstoppable";
    if (s.totalCommits >= 1500) return "The Machine";
    if (s.mostActiveDay.name === "Saturday" || s.mostActiveDay.name === "Sunday") return "The Weekend Warrior";
    if (s.starsEarned >= 100) return "The Main Character";
    if (s.activeDays / Math.max(1, s.calendarData.length) > 0.6) return "The Daily Shipper";
    return "The Side-Quest Coder";
  },
};

export const deepQuips = {
  secret(s: Stats) {
    const d = s.deep!;
    const share = d.privateCommits / Math.max(1, d.privateCommits + d.publicCommits);
    if (share >= 0.8) return "What are you hiding? (Don't answer that.)";
    if (share >= 0.5) return "Most of your best work is top secret.";
    if (share > 0) return "A few secrets. Everyone needs some.";
    return "Nothing private. An open book.";
  },
  clock(s: Stats) {
    const { hours, lateNight } = s.deep!;
    const peak = hours.indexOf(Math.max(...hours));
    const night = lateNight > 0 ? ` Plus ${lateNight} after midnight.` : "";
    if (peak < 5) return "Your best work happens when everyone else is asleep.";
    if (peak < 9) return `Up before the coffee's ready.${night}`;
    if (peak < 12) return `Morning person. Ship it before lunch.${night}`;
    if (peak < 14) return `Lunch break? Never heard of it.${night}`;
    if (peak < 18) return `Afternoon flow state, locked in.${night}`;
    if (peak < 21) return `Evening shift. The real work starts after dinner.${night}`;
    return `Night owl hours. The keyboard glows brighter after dark.${night}`;
  },
  voice(s: Stats) {
    const { fix, add } = s.deep!.counts;
    if (fix > add * 1.2) return "You fix more than you build. The bugs know your name.";
    if (add > fix * 1.2) return "Always building, rarely fixing. Bold strategy.";
    return "Perfectly balanced: build, break, fix, repeat.";
  },
  drama(s: Stats) {
    const short = s.deep!.shortest?.message;
    return short && short.length <= 4 ? `Also, you once wrote "${short}" and hit commit. Iconic.` : "We felt that one.";
  },
  ai(s: Stats) {
    const ai = s.deep!.ai!;
    const share = ai.commits / Math.max(1, s.deep!.commitsRead);
    const top = ai.tools[0]?.[0];
    if (share >= 0.75) return top ? `You and ${top} are basically one person now.` : "At this point it's a group project.";
    if (share >= 0.4) return top ? `${top} deserves a line on your resume. Maybe.` : "A real team effort.";
    if (share >= 0.1) return "A little help from your robot friends.";
    return "Mostly you, with the occasional assist.";
  },
  lines(s: Stats) {
    const { added, deleted } = s.deep!;
    if (deleted > added) return "You deleted more than you wrote. Marie Kondo would be proud.";
    if (added >= 50000) return "That's a novel. Several, actually.";
    return "Every line counts. Some of them twice.";
  },
  repo(s: Stats) {
    return s.deep!.ghosted.length ? "Gone, but not forgotten. Okay, mostly forgotten." : "Not one ghosted repo. Commitment issues: none.";
  },
};

export const prQuips = {
  prs(s: Stats) {
    const p = s.prs!;
    const rate = p.merged / Math.max(1, p.sampled);
    if (p.fastest && p.fastest.hours < 0.25) return `One got merged in ${Math.max(1, Math.round(p.fastest.hours * 60))} minutes. Did anyone actually read it?`;
    if (p.opened >= 100) return "You open pull requests like browser tabs.";
    if (rate >= 0.9) return "Your PRs get merged like they owe you money.";
    if (p.merged === 0) return "Some pull requests are just thoughts and prayers.";
    if (rate < 0.5) return "Half of them are still waiting for a yes.";
    return "Ship it, review it, merge it. Repeat.";
  },
  oss(s: Stats) {
    const o = s.openSource!;
    const top = o.repos[0];
    if (o.others === 0) return top.stars >= 1000 ? "You built something people actually bookmark. Rare." : "Strangers starred your code. That's the dream.";
    if (top.stars >= 50000) return "Your code ships inside things millions of people use. Casual.";
    if (o.repos.some((r) => !r.mine && r.merged > 0)) return "Somebody merged your PR into a project with thousands of fans. Frame it.";
    if (o.others >= 3) return "You leave the internet better than you found it.";
    return "Open source thanks you. Probably in a changelog.";
  },
  issues(s: Stats) {
    const i = s.issues!;
    if (i.opened >= 50) return "Professional bug reporter. Should be on your resume.";
    if (i.closed >= i.sampled && i.sampled > 0) return "You close everything you open. Rare behavior.";
    if (i.closed < i.sampled / 2) return "Opened: lots. Closed: we'll get to it.";
    return "Spotting problems is half the job. The other half is also problems.";
  },
};
