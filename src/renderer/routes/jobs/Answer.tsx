import type { ReactNode } from 'react'
import ReactMarkdown, { defaultUrlTransform, type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { oppLinkId, promptTitle, shortDate, type PromptAnswer } from '../../../shared/jobs'
import { hrefs } from '../../jobs/route'
import { LinkText } from './common'

// The answer for one prompt version, quoted above its results. It is the
// engine's markdown (agent-written, so untrusted): no raw HTML, no images, its
// headings drawn as bold lines so the page keeps one title, `opp:<id>` links
// open that role here, web links go through the checked link function, and
// anything else is plain text.

/** Keep opp: links for the renderer below; everything else gets react-markdown's safe default. */
const urlTransform = (url: string): string => (oppLinkId(url) ? url : defaultUrlTransform(url))

function components(version: number, known: ReadonlySet<string>): Components {
  const strong = ({ children }: { children?: ReactNode }) => <p className="font-semibold text-ink">{children}</p>
  return {
    h1: strong,
    h2: strong,
    h3: strong,
    h4: strong,
    h5: strong,
    h6: strong,
    img: ({ alt }) => <span>{alt}</span>,
    a: ({ href, children }) => {
      const id = oppLinkId(href)
      if (id) {
        return known.has(id) ? (
          <a href={hrefs.role(version, id)} data-opp={id}>
            {children}
          </a>
        ) : (
          <span title="This role is no longer listed">{children}</span>
        )
      }
      return href ? (
        <LinkText text={href} link={href}>
          {children}
        </LinkText>
      ) : (
        <span>{children}</span>
      )
    },
  }
}

export function Answer({ answer, version, known }: { answer: PromptAnswer | null; version: number; known: ReadonlySet<string> }) {
  if (!answer) {
    return (
      <div className="rounded-[var(--r-lg)] border border-dashed border-hair-strong px-5 py-4">
        <p className="font-medium text-ink">No answer for {promptTitle(version)} yet</p>
        <p className="label mt-1">The engine writes one at the end of each run that uses this prompt: what it found, which companies stand out, and why.</p>
      </div>
    )
  }
  return (
    <figure className="rounded-[var(--r-lg)] border border-hair bg-sunken px-4 py-4 sm:px-6 sm:py-5">
      <figcaption className="label [overflow-wrap:anywhere]">
        What the crawler found for {promptTitle(version)} · {shortDate(answer.createdAt)} · {answer.agent ?? 'rules summary'} ·{' '}
        <a href={hrefs.run(answer.runId)}>{answer.runId}</a>
      </figcaption>
      <blockquote data-answer="" className="mt-3 max-w-[72ch] space-y-3 text-[16px] leading-[1.7] text-ink select-text [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6">
        <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml urlTransform={urlTransform} components={components(version, known)}>
          {answer.answer}
        </ReactMarkdown>
      </blockquote>
    </figure>
  )
}
