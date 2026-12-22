// The six services, in the three groups shown on the home and Services pages.
// `summary` is for the home page and `detail` for the Services page.
// Other pages link to `id`, so keep it when a service is renamed.
export const serviceGroups = [
  {
    name: 'Keep up',
    services: [
      {
        id: 'ai-strategy',
        name: 'AI strategy',
        summary:
          'Find where AI is worth the money, what to do first and what to leave alone.',
        detail:
          'We talk to the people who do the work, list the jobs AI could take on, and rank them by what they would save and how hard they are to change. You get a short plan: what to do first, what can wait, and what to leave alone.'
      },
      {
        id: 'staying-current',
        name: 'Staying current',
        summary:
          'We test new models and tools for you, and tell you when a change is worth making.',
        detail:
          'We follow new models and tools so that you do not have to. When something would make your setup better or cheaper, we test it on your kind of work and tell you whether to switch.'
      }
    ]
  },
  {
    name: 'Spend less',
    services: [
      {
        id: 'cost-and-software-review',
        name: 'Cost and software review',
        summary:
          'Look at what you pay for and what is still done by hand, then cut what AI can replace.',
        detail:
          'We go through your subscriptions and the work still done by hand between them. You get a list of what to keep, what to cancel and what AI could take over, with the running cost of each option.'
      },
      {
        id: 'operating-model',
        name: 'Operating model',
        summary:
          'Decide what agents do, what people approve, and how roles change around them.',
        detail:
          'When agents take on routine work, people’s jobs change too. We agree with you which steps an agent does, which ones a person approves, and who is responsible when something goes wrong.'
      }
    ]
  },
  {
    name: 'Get more done',
    services: [
      {
        id: 'ai-factories',
        name: 'AI factories',
        summary:
          'Turn repeat work such as quotes, invoices or support into a workflow that agents run and your team checks.',
        detail:
          'An AI factory is a repeatable workflow. Work comes in, agents do the routine steps in the same order every time, and a person approves the result. We design it, build it and run it alongside your current process until you trust it.'
      },
      {
        id: 'agents-and-mcp-apps',
        name: 'Agents and MCP apps',
        summary:
          'Connect AI to the software you already use, so it can work from Claude, ChatGPT or your own tools.',
        detail:
          'MCP is a standard way to connect AI to your software. We build the connections, so your team can ask Claude or ChatGPT about an order or a customer and act on the answer. Where a chat is not enough, we design a proper screen for it. We have been building interfaces since 2016.'
      }
    ]
  }
];
