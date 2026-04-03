import {
  buildCreateListLaunchHref,
  resolveCreateListOrigin,
} from "@/features/audiences/utils/newListLaunch";

describe("newListLaunch", () => {
  it("[audiences-create-list-launch-href-includes-origin] includes the current route as encoded origin when launching create-list", () => {
    const href = buildCreateListLaunchHref(
      "/directory/all",
      new URLSearchParams("sort=quality_score_desc&page=2")
    );

    expect(href).toBe(
      "/saved-by-you?create=1&origin=%2Fdirectory%2Fall%3Fsort%3Dquality_score_desc%26page%3D2"
    );
  });

  it("[audiences-create-list-origin-sanitization] keeps only safe relative origins and removes create overlay params", () => {
    expect(
      resolveCreateListOrigin(
        "/directory/all?sort=quality_score_desc&create=1&origin=%2Fsaved-by-you"
      )
    ).toBe("/directory/all?sort=quality_score_desc");
    expect(resolveCreateListOrigin("https://malicious.example/path")).toBeNull();
  });
});

