// @vitest-environment jsdom

import React from "react";
import { render, screen } from "@testing-library/react";
import ProjectPage from "@/app/projects/[project_name]/page";

const mocks = vi.hoisted(() => ({
  ProjectPageClient: vi.fn(({ projectName }: { projectName: string }) => (
    <div>Project page client for {projectName}</div>
  )),
}));

vi.mock("@/features/project/components/project-page-client", () => ({
  __esModule: true,
  default: mocks.ProjectPageClient,
}));

describe("projects route", () => {
  beforeEach(() => {
    mocks.ProjectPageClient.mockClear();
  });

  it("[projects-page-renders-project-summary] renders the project summary page for the requested project slug", async () => {
    const page = await ProjectPage({
      params: Promise.resolve({ project_name: "dopamyn_fun" }),
    });

    render(page);

    expect(mocks.ProjectPageClient).toHaveBeenCalledWith(
      { projectName: "dopamyn_fun" },
      undefined
    );
    expect(screen.getByText("Project page client for dopamyn_fun")).toBeInTheDocument();
  });
});
