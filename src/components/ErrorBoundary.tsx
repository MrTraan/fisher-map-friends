import { Component, type ContextType, type ReactNode } from 'react'
import { LangContext } from '../i18n/useLang'

interface Props {
  /** The page's address: leaving the one that failed tries again. */
  address: string
  children: ReactNode
}

/** Shows a message in place of what fails, which would otherwise leave the whole page blank. */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  static contextType = LangContext
  declare context: ContextType<typeof LangContext>
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidUpdate(last: Props) {
    // oxlint-disable-next-line react/no-did-update-set-state -- once, and only after a failure
    if (this.state.failed && last.address !== this.props.address) this.setState({ failed: false })
  }

  render() {
    if (!this.state.failed) return this.props.children
    const { t } = this.context
    return (
      <section className="crash" role="alert">
        <h2>{t.crash.title}</h2>
        <p>{t.crash.text}</p>
        <button type="button" className="button" onClick={() => window.location.reload()}>
          {t.crash.reload}
        </button>
      </section>
    )
  }
}
