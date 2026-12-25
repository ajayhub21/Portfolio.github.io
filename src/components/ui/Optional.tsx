import { Component, type ReactNode } from 'react'

/** For extras such as the 3D sea and the chat: if one breaks, only it disappears, never the page. */
export class Optional extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }

  static getDerivedStateFromError() {
    return { broken: true }
  }

  render() {
    return this.state.broken ? null : this.props.children
  }
}
