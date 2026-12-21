import { Component } from "react";

// Every page works without its 3D view, so a device that cannot draw one
// simply does not show it.
class MapBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default MapBoundary;
