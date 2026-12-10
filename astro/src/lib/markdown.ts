import MarkdownIt from 'markdown-it';

const markdown = new MarkdownIt({ html: true, linkify: true, typographer: true });

markdown.linkify.set({ fuzzyLink: false });

export const renderMarkdown = (source: string): string => markdown.render(source);

export const renderInlineMarkdown = (source: string): string => markdown.renderInline(source);
