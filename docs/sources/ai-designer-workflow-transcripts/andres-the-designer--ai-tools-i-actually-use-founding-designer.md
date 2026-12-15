# ai tools I actually use (founding designer)

- **Channel:** Andres The Designer
- **URL:** https://www.youtube.com/watch?v=GXj-FqwYWso
- **Duration:** 11:14
- **Upload Date:** 2026-11-26
- **Word Count:** 2,168

---

## Transcript

[music] Over the past year, it seems like we've gone through it's so over to we're so back to design is dead. I'm canceling my Figma subscription. Actually, the Figma can get to the canvas [music] is dead. Can't forget about that one. To actually, I'm creating an agent loop that creates multiple variants of designs on paper. It's been an insane year. And if you're feeling overwhelmed,

I don't blame you. But if you're also feeling excited, I don't blame you either. There's a lot to be excited about. And in this video, I'm going to be talking about the AI tools I actually use as a founding designer at a tech startup called Flow Glad based out of New York City where I'm actually contributing to our production codebase. And in the year and a half that I've

been there, we've basically built three different web apps, about four different variants of our marketing website. And in my personal time, I've also created an open source chat app that has a whole bunch of different models that you can use [music] in one interface and tons of little like experiments and designs and little marketing sites as well. My

workflows have completely changed just in the last two years. And so I'm hoping that this video can help you gain some context of what AI tools might be worth picking up and what tools might not be. And just as a heads up, this video is sponsored by A Vec, but they reached out to me because I actually use their product. So they probably would have been mentioned in this video anyway.

Like every great warrior, they need a primary weapon. And the main weapon that has stood the test of time for me isn't Figma, it's not paper, it's not Desim, it's not Lovable, it's not any of those tools. And you probably guess what it is. It's Claude. Specifically, their desktop app and their $200 per month plan, which can give you about $15,000 worth of Opus 5.5 compute or around

$3,000 worth of Fable 5.2 compute depending on how much you use it. And I actually hit those limits, believe it or not. So why Claude and not Codex? For me personally, as of November 2026, I've been kind of disappointed with Codex's quality out of the box. I know I install a whole bunch of design skills and prompt my way into creating beautiful designs. I'm well aware of that, but I

just feel that with Opus 5.5 I'm doing less of that sort of work and it just gets the sort of direction that I want to go from a design perspective. And that can change, by the way. I'm not just a Claude shill. If Codex releases a model that is really great in design and really understands my intent, then I'm switching over. But the point is that choosing one of these providers at their

max plan to me is the biggest bang for buck because I actually use these tools pretty heavily. So if I'm using Claude's $200 per month plan, why do I still use Cursor? Aren't their API prices more expensive? And isn't their default to Grok model worse than Claude? To understand why I use Cursor, you have to understand cloud agents and the benefits of using cloud agents as a

designer. There are agents that run in the cloud instead of your computer, and they're awesome for doing work in the background while I'm commuting, while I'm exercising, while I'm sleeping, while I'm doing all these different things where my laptop for one reason or another might not be available. And yes, Claude, Codex, Cursor, they all have different variants of cloud agents.

However, there is a big difference between Cursor agents and everybody else. Cursor actually has a built-in virtualized computer-like environment, where Claude doesn't have those tools and neither does Codex. So if I'm making changes to our production codebase and I want to ensure that those changes are bug-free and actually work by clicking on the interface, which is what our

customer does, and not just reviewing the code itself, having a virtualized computer environment becomes really, really important. Agents can smoke test different workflows like creating a chat, creating a space, inviting a user, attaching a file to a chat, and all sorts of different changes that you make, you can verify that those changes actually work by prompting an agent to

screen record itself doing that action and using that screen recording, attaching it to the PR as proof that the feature that you built out actually works. It's one of the best ways that I know to get smaller changes into a codebase where quality can be easily verified through a screen recording. Despite everyone saying design is dead and the canvas is dead, I still find the

canvas really helpful for my actual job. But I'll be real, I do tend to use the canvas less and I'm using the canvas more as exploration when I'm trying to think through an idea versus just trying to ship to production. And yes, I'm actually spending less time manually tweaking details, but tweaking those details are still very important, so I don't want those controls to go away.

Prompting through every design change and intent that I have isn't the best experience in my opinion. When it comes to these different tools, I'll be honest, I'm jumping between Figma, Paper, and Descript right now. I don't really have super clear opinions yet about which tool I'm using and why. They all kind of overlap in some ways, but for context, Figma is still the most

fully featured design tool out there. It also feels a lot like bloat. It's pretty complicated to use sometimes and it slows me down, which is when I start using Paper. And Paper is really great for agents because Paper basically renders true HTML and CSS and React components under the hood, so agents really understand that stuff and are able to build on Paper really quickly.

And Descript is really special out of all these three because they actually render a code canvas. [clears throat] So every screen, every frame that you see on this canvas is actually being rendered from your codebase, which is pretty insane. And they do some things by default out of the box, like create some of these user flows for you automatically so you can get a good idea

of what the current edge cases and states might be when someone onboards onto your product. It's super nice. I think Descript [music] and their team is very talented. I'm also a big fan of Paper and their team as well. And Figma is also producing a lot of great work too. I feel like we're really spoiled in this department. I'm using all three tools [music] and that's just the

reality. I don't know what's going to happen to the canvas moving forward, but there you have it. That's my honest take. So, let's talk about vision. Have you ever wished that you could carefully measure the alignment, div layout, and structure of page on a website? Well, Measure does a really good job of doing that, and it's free. It's a Chrome extension that you can install, and I

use it almost every day. When something is off, I can just take a screenshot of the annotations, and since it's a Claude, and it can get it fixed pretty well. It also just works across any website pretty easily. So, if you're really curious like me, you can inspect the alignment and div structure and layouts and the front-end code of how some of these interfaces are created

using this tool. An honorable mention in this category is Agent Station. Now, while they don't allow you to inspect different things, they do allow you to comment on specific places so you're not repeating yourself on where you want the button placement to be, and it kind of allows you to make your prompts a little bit less verbose and more specific cuz

you could just drag a comment thing. But Claude also has this out of the box now, so I I haven't really used Agent Station recently. I'm just using the default comment tool in Claude. [music] All right. So, something you got to know about me is that I hate emails. I hate reading them, I hate writing them, and I specifically hate reading AI-generated slop emails. It enrages me.

So, when I stumbled across Aveck, I was pleasantly surprised with [music] their product, their craft, and their entire feature set. Aveck is a free email app for iOS and macOS that connects to your existing Gmail accounts and acts [music] as a complete replacement, which is great because I hate using the native Gmail interface. Aveck feels like a breath of fresh air. If you're using

their product and you care about craft, you're going to feel right at home using their platform. It uses AI to prioritize my inbox. It can show an email one by one in a Tinder-like stack, and it has the best native voice-like feature that can take what I say and make it sound more professional. So, thank you to Relate for sponsoring this video. Go check them out using the link down

below. So, despite the fact that I have the ability to create a website custom without using Framer, I prefer not to. I've actually done that before at Flowglad. We migrated our site off of Framer and quickly realized all the different ways that Framer made our life easier. For example, it was really easy to be able to inspect details on the canvas and make subtle changes and

just click publish. And not everybody wants to be able to download our monorepo into their local machine, get them set up with all the dependencies, be able to go through code review, go through CI, and get their changes merged just when they want to change a headline. And Framer has an MCP which now connects to my Cloud agents and so I can actually

prompt changes directly in Cloud onto Framer or use a Framer agent. There's so many different ways now that I can actually update this Framer site without even going to the Framer site, which is amazing because when I do want to go to the Framer site, I'm making very specific fine-tuned changes, clicking on publish and being done. And when I'm doing some of the more tedious work that

I don't really want to spend time on, I can have Cloud do it. I'm pretty much using Framer for any sort of marketing website and only really considering to build it custom if I'm building something that's closer to a web app and not a website and something that's looking really complex to do. So, Mobbin has been one of the best plugins for Cloud. Without it out, it's

basically a design library of real-world inspiration of how products are built, their user flows. And Mobbin has this really cool MCP that you can give to Cloud, which gives it those reference materials. So, when it's creating a design, it has those reference materials in mind. Cloud without those reference materials really creates a lot of slop and Mobbin basically helps reduce the

amount of slop that Cloud creates out of the box because it's using real-world inspiration. Now, what I tend to do is choose about or four sources of inspiration so that Claude has a good reference material because the library is huge. So, just connecting Mob into Claude, I don't think it'll be enough. We really got to prompt it to how to use the Mob and MCP. Um, but yeah, so really

great tool. I use it. I love it. All right, now time for rapid fire. Here's some of the tools that I use in my tech stack that are essential part of my job super fast. First is CodeRabbit. It analyzes my pull requests automatically and identifies bugs. It's great for quality control. Vercel, it's how I host my open source chat app. It's where I buy my domains and I'm also

using them more and more every day for their their AI gateway and tons of other cool stuff. PostHog is one of my favorite analytical tools for our web app. It gives us lots of great insights to the places where users might drop off during onboarding and they have this really powerful agent that helps uncover those issues as well. If you're a designer, would love to hear what you're

using in the comments down below. And also, what are some of the overrated ones that everyone's hyped on, but you think it's lame? Let me know what those are too. I'll tell you next time. Batman out.
