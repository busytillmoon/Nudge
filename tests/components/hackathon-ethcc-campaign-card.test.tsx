// @vitest-environment jsdom

import React from "react";
import { render, screen } from "@testing-library/react";
import { HackathonEthccCampaignCard } from "@/components/hackathon-ethcc-campaign-card";

describe("HackathonEthccCampaignCard", () => {
  it("[hackathon-ethcc-campaign-card-landing-preview] renders Pulse Hydration campaign preview with funding progress", () => {
    render(<HackathonEthccCampaignCard />);

    expect(screen.getByRole("heading", { name: "Pulse Hydration" })).toBeInTheDocument();
    expect(screen.getByText("Fitness")).toBeInTheDocument();
    expect(screen.getByText("5h 59m")).toBeInTheDocument();
    expect(screen.getByText(/\$2,400/)).toBeInTheDocument();
    expect(screen.getByText(/\$5,000/)).toBeInTheDocument();
    expect(screen.getByText(/\$36/)).toBeInTheDocument();
    expect(screen.getByText(/available to claim/)).toBeInTheDocument();
    expect(screen.getByText("DM All")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /join campaign/i })).not.toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: /funding progress/i })).toBeInTheDocument();
  });
});
