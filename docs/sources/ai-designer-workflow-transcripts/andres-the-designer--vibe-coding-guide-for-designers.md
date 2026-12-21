# Vibe Coding Guide for Designers

- **Channel:** Andres The Designer
- **URL:** https://www.youtube.com/watch?v=bV3JILGbKfE
- **Duration:** 8:45
- **Upload Date:** 2026-02-01
- **Word Count:** 1,663

---

## Transcript

If you're a designer like me who cares about craft, you're probably sick of all the AI slop, ugly interface, blue purple gradient ass designs that are out there. And don't worry, I'm about to save you some serious time here because I just spent the past 9 months vibe coding, spending countless hours trying to get AI to turn my designs into pixel perfect

code, and I'm finally ready to share everything that I've learned from a designer's perspective. If you don't know who I am, my mom calls me Andres, but you can call me Batman. Founding designer at a fintech startup called Flowlad. So, I've been doing this as my [music] actual job. I pushed over 115,000 lines of production grade code, and I'm currently in the middle of a

massive redesign. I'll be talking about the tools that I've used, the different workflows that I've tried, how I've set up my Figma file to get the best results, and tons [music] of tips in between. And all of this is for free because I'm Batman, obviously. So, let's talk about Figma make. You're probably creating sexy designs in Figma and wondering what's the best way to

convert my designs into code using AI. You have a couple different options, and I'll share which method I personally like best, but the easiest and simplest option is right-clicking on your designs in Figma and just clicking send to Figma, their very own AI coding tool. But there are some problems with this. See, it's great for creating quick prototypes, interactive games, and

simple websites you can actually publish super fast. Yes, you can even click on elements and edit them directly, which is super nice. However, if you want to customize existing components on larger production codebase, there isn't a straightforward way to do that. See, there's a GitHub integration, but it's only a one-way connection for new repositories. I still use Figma, but

mainly for testing out ideas, not pushing out production code components. If you want to get a good idea of what you can build with Figma, check out their gallery page. Tons of cool examples there. Let's talk about Lovable, one of the most popular vibe coding tools. But as of the making of this video, you can't natively connect Figma to Lovable. So,

you won't be able to get those pixel perfect implementations of your designs. Yes, you can upload a screenshot of your designs, but we all know how that works. And it's kind of a dealbreaker for me. And Lovable, at least when they started, was notorious for creating those purple and blue gradient like design. But enough about that. We're designers. What

about the vibe coding tools that can connect to Figma? [music] With V0ero, you can connect to Figma. You can copy a link from your selection and Vzero will read the exact color variables, fonts, images, and if you're using auto layout, you'll get an even better result. Bolt, another vibe coding tool, can also do this in replet as well. These are all tools that are worth

trying out if you want to turn your designs into [music] code level experiments. However, if you want to turn your designs into production grade code like me, you want to use a completely different tech stack, which brings [music] me to Cursor. So, let's talk about Cursor, the tool that I've been personally using the most. See, Cursor is an AI powered code

editor. It connects directly to GitHub repositories, which will give you access to all existing code components, logic, and [music] functionality. It's definitely more complex if you haven't coded before, but it's way more powerful because it was initially created for software engineers. But design is slowly making its way into the platform, especially since they launched their new

visual editor, which allows you to edit code with this familiar design panel, or you can select on an element and have AI make those changes for you. And here's the best part, can actually connect Figma to Cursor using Figma's MCP server. Once connected, you can copy the link from your Figma designs and paste it into cursor. Then it can extract all

sorts of precise design details like colors, font spacing, auto layout, and more. It's phenomenal. It works great when prompted correctly. [music] However, if you think that just connecting Figma MCP to cursor is going to solve all your problems, sorry, bro, you're in for a tough time. >> [music] >> See, the most important aspect about my tech stack is getting parody between

code components and my design components in Figma. One of the first things I did at Flowlad was migrate our entire component library to Shaden and use a Figma file that already had those shaden components built in. This action alone set the foundation for getting a high quality implementation of my designs. This design file has the same color variables and global CSS in my codebase.

This design file has the same core components that already exist in my codebase. This design file uses Telwin CSS variables that match the Tailwind classes in my codebase. After all this time, I realized this parody was an essential part of getting my designs pixel perfect in code. And I'll share a link of the paid version of the Figma file I use and a free version. And

special shout out to Desen, a really cool AI tool that you should keep your eye on, which will basically reveal all the code components that you have and use your existing design system to be able to prototype different things. back to cursor and code parody. This code parody wasn't enough if I didn't match it with a proper workflow. [music] So, I'll be talking about that next.

So, while I'm a big fan of using really complex, powerful AI coding tools, I'm also a big fan of keeping things super simple when creating my portfolio, which is why I've built mine on Framer. Framer is a no-de website builder designed for creatives with taste. [music] And you can see that with Framer's gallery page. It's filled with really cool designs and

interactions that make me want to trash my portfolio and start over. And you can use their AI workshop tool and create all sorts of cool interactive components onto your site. It's actually insane what people have built already. Check it [music] out using the link down below. So, let's talk about the Flash workflow. Meant to be fast, obviously. Let's say I

wanted to create a new card-based component I had already designed in Figma. I'll copy and paste the link and prompt cursor to create a markdown file of all the design details extracted using the Figma MCP server. Then I'll refer back to that markdown and prompt it to create that component. And just like that, I've converted designs into pixel perfect code. However, sometimes

[music] this workflow won't work for more complicated things like creating this date picker component because it has nested components and more complex logic that will likely create bugs if I just try to oneshot this. So, you should probably hear about the Batman workflow. See, the Batman workflow is deeply strategic, investigative, and precise. It often involves some degree of

research and planning with AI. It's often best suited for when your designs involve deeper logic and potential back-end work. In this case, let's talk about implementing this calendar picker I've designed. Before I start blind, all guns blazing using Figma MCP. I got to think about this. I asked Cursor to do some research first and investigate what

[music] graph component library we're using and if our codebase is set up to handle this new logic. This is the research step. I discovered that we're using the Tremor component library and they've had some variations of this date printer picker already which is great news because after the research step then comes the planning step. I ask cursor to read through this game plan

template that Agree has put together then create a new game plan and in this markdown file I also added design context using Figma MCP server and then I also added a code example for code context linking to Tremor's date range picker component. the better and more specific this game plan document is, the more pixel perfect and bug-free my implementation will be. If you take

anything away from this video, it's basically how you can extract context from your designs and your codebase onto a markdown file and then use that markdown file or this game plan as a launching off point to get precise AI implementation. That's really the secret sauce. This often gets me the best results. Not perfect, but good. And sometimes to fill in the gaps, I'll open

the Chrome inspector tool to inspect how the date range picker component is configured. And then I could just copy and paste the HTML element and ask it to change specific things within that component if needed. The copying and pasting of HTML has also been pretty useful in this like fine-tuning step of the of the process. Once I'm done, then it's the approval step. I'll ask Cursor

to create a pull request with my code changes. And we're also using some AI code reviewing tools like Code [music] Rabbit, Cubic that will help basically review if I've made any sort of any mistakes or any bugs. So, I know I've covered a lot in this video and I'm planning on making a cursor tutorial for designers where I go through this workflow a little bit in more detail

step by step. So, you'll probably want to subscribe and turn on notifications so you get alerted when that comes out. For now, you can watch this video next. May God bless you. Batman out.
