// Lets a visitor's own AI agent use the site through WebMCP, a draft standard:
// https://webmachinelearning.github.io/webmcp/
// Browsers without it skip all of this. The visitor sees what the agent does.
import { serviceGroups } from '../services';
import { site } from '../site';

interface Tool {
  name: string;
  description: string;
  inputSchema: object;
  outputSchema: object;
  annotations?: { readOnlyHint: boolean };
  execute: (input: Record<string, unknown>) => Promise<object>;
}

const FIELDS = ['name', 'email', 'content'];

const showActivity = (text: string) => {
  const panel = document.querySelector<HTMLElement>('#agent-activity')!;
  panel.hidden = false;
  const list = panel.querySelector('ul')!;
  if (list.lastElementChild?.textContent === text) return;
  const item = document.createElement('li');
  item.textContent = text;
  list.append(item);
};

const listServices: Tool = {
  name: 'list-services',
  description:
    'Lists the services Appfocused offers to small and medium-sized businesses, with a description and link for each.',
  inputSchema: { type: 'object', properties: {} },
  outputSchema: {
    type: 'object',
    properties: { services: { type: 'array', items: { type: 'object' } } },
    required: ['services']
  },
  annotations: { readOnlyHint: true },
  async execute() {
    const services = serviceGroups.flatMap((group) =>
      group.services.map(({ id, name, summary, detail }) => ({
        name,
        summary,
        detail,
        url: new URL(`/services/#${id}`, location.origin).href
      }))
    );
    showActivity(`Read about our ${services.length} services`);
    return { services };
  }
};

// What the agent wrote last, so it can correct itself but not the visitor
const written = new Map<string, string>();

const fillContactForm: Tool = {
  name: 'fill-contact-form',
  description:
    'Fills in the contact form on this page for the visitor. It does not send it: the visitor checks the details and presses Send.',
  inputSchema: {
    type: 'object',
    properties: {
      name: { type: 'string', description: 'The visitor’s name' },
      email: { type: 'string', description: 'The visitor’s email address' },
      content: {
        type: 'string',
        description: 'The job or question they want help with, in their words'
      }
    }
  },
  outputSchema: {
    type: 'object',
    properties: { status: { type: 'string' } },
    required: ['status']
  },
  async execute(input) {
    const form = document.querySelector<HTMLFormElement>('#contact-form')!;
    const filled: string[] = [];
    const problems: string[] = [];

    // Browsers do not check the input against the schema
    for (const key of FIELDS) {
      const value = input[key];
      if (value === undefined) continue;
      const field = form.elements.namedItem(key) as
        HTMLInputElement | HTMLTextAreaElement;
      if (typeof value !== 'string') {
        problems.push(`${key} must be text`);
      } else if (field.value && field.value !== written.get(key)) {
        problems.push(`${key} was left as the visitor typed it`);
      } else {
        field.value = value;
        written.set(key, field.value);
        if (field.checkValidity()) filled.push(key);
        else
          problems.push(
            `${key} was not accepted: ${field.validationMessage.replace(/\.$/, '')}`
          );
      }
    }

    if (filled.length > 0) {
      form.scrollIntoView({ block: 'center' });
      showActivity(
        'Filled in the contact form. Please check it before you send it.'
      );
    }
    return {
      status: [
        filled.length
          ? `Filled in: ${filled.join(', ')}.`
          : 'Nothing filled in.',
        ...problems.map((problem) => `Note: ${problem}.`),
        'The message has NOT been sent. Ask the visitor to check the form and press Send, and do not tell them it was sent or received.',
        `They can also call ${site.phone.label}.`
      ].join(' ')
    };
  }
};

const register = async ({ name, execute, ...natural }: Tool) => {
  const page = window as any;
  if (page.toolManager) {
    // The December 2026 draft
    await page.toolManager.registerTool({
      name,
      execute,
      naturalLanguageProperties: natural
    });
  } else {
    // Chrome 159
    const context = (document as any).modelContext;
    await context?.registerTool({ name, execute, ...natural });
  }
};

for (const tool of [listServices, fillContactForm]) {
  register(tool).catch((error) => console.warn('WebMCP:', tool.name, error));
}
document
  .querySelector('#agent-activity button')!
  .addEventListener('click', (event) => {
    (event.currentTarget as HTMLElement).closest('aside')!.hidden = true;
  });
