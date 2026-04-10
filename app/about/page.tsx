import type { Metadata } from "next";
import BackgroundSlideshow from "@/components/BackgroundSlideshow";

export const metadata: Metadata = {
  title: "About — James Plant Photography",
  description:
    "James Plant is an experienced portrait photographer based in Essex, working across London and Essex.",
};

export default function AboutPage() {
  return (
    <>
      <BackgroundSlideshow />
      <main className="page">
        <div className="content inner-page">
          <p className="section-heading">About</p>
          <div className="about-content">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/img/profile-photo.jpg"
              alt="James Plant, portrait photographer"
              className="profile-img"
              width={144}
              height={176}
            />
            <div className="about-text">
              <p>
                <strong>Thank you</strong> for taking the time to look at my
                site.
              </p>
              <p>
                I am an experienced portrait photographer with 5+ years of
                experience. I take real pride in the quality of my work and
                genuinely enjoy working closely with each client to get the best
                from every session.
              </p>
              <p>
                I work with both studio and natural light, and can deliver
                professional business headshots, creative modelling portfolios,
                maternity and family portraits, and fashion photography.
              </p>
              <p>
                Please enjoy the selection of work in the gallery, and get in
                touch if you have any questions or would like to book a session.
              </p>
              <div className="about-meta">
                <strong>James Plant</strong>
                <p>Premium Portrait Photographer &mdash; Essex, UK</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
