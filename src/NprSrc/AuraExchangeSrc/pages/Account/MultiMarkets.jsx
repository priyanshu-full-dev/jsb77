import { useSelector } from "react-redux";
import { useEffect, useState } from "react";
import SportsMatchesList from "../../components/SportsMatchesList";
import HorseFilteredMatches from "../Sports/Horse/HorseFilteredMatches";
import GreyhoundFilteredMatches from "../Sports/Greyhound/GreyhoundFilteredMatches";
import { subscribeToAuraEventsData } from "../../../../socketClient";

const MultiMarkets = () => {
  const [pinnedEvents, setPinnedEvents] = useState([]);
  const [pinnedTrackNames, setPinnedTrackNames] = useState([]);

  useEffect(() => {
    const unsubs = [4, 1, 2].map((sportId) =>
      subscribeToAuraEventsData({ sportId }),
    );
    return () => {
      unsubs.forEach((unsub) => {
        if (typeof unsub === "function") unsub();
      });
    };
  }, []);

  useEffect(() => {
    const loadPinnedEvents = () => {
      setPinnedEvents(JSON.parse(localStorage.getItem("pinnedEvents") || "[]"));
    };
    loadPinnedEvents();
    window.addEventListener("pinnedEventsUpdated", loadPinnedEvents);
    return () =>
      window.removeEventListener("pinnedEventsUpdated", loadPinnedEvents);
  }, []);

  useEffect(() => {
    const loadPinnedTracks = () => {
      setPinnedTrackNames(
        JSON.parse(localStorage.getItem("pinnedTrackName") || "[]")
      );
    };
    loadPinnedTracks();
    window.addEventListener("pinnedTrackNameUpdated", loadPinnedTracks);
    return () =>
      window.removeEventListener("pinnedTrackNameUpdated", loadPinnedTracks);
  }, []);

  const horseMatches = useSelector((state) => state?.horse?.horseRaceList);
  const greyhoundMatches = useSelector(
    (state) => state?.greyhound?.greyhoundRaceList
  );
  const auraCricketMatches = useSelector(
    (state) => state.auraMatches?.cricket?.matches?.data
  );
  const auraTennisMatches = useSelector(
    (state) => state.auraMatches?.tennis?.matches?.data
  );
  const auraSoccerMatches = useSelector(
    (state) => state.auraMatches?.soccer?.matches?.data
  );
  const legacyCricketMatches = useSelector(
    (state) => state.matches?.cricket?.matches?.data
  );
  const legacyTennisMatches = useSelector(
    (state) => state.matches?.tennis?.matches?.data
  );
  const legacySoccerMatches = useSelector(
    (state) => state.matches?.soccer?.matches?.data
  );

  const cricketMatches = auraCricketMatches?.length ? auraCricketMatches : legacyCricketMatches;
  const tennisMatches = auraTennisMatches?.length ? auraTennisMatches : legacyTennisMatches;
  const soccerMatches = auraSoccerMatches?.length ? auraSoccerMatches : legacySoccerMatches;

  const filteredHorseMatches =
    horseMatches
      ?.map((match) => ({
        ...match,
        children: match.children?.filter((child) =>
          pinnedTrackNames.includes(child.ename)
        ),
      }))
      .filter((match) => match.children?.length > 0) || [];

  const filteredGreyhoundMatches =
    greyhoundMatches
      ?.map((match) => ({
        ...match,
        children: match.children?.filter((child) =>
          pinnedTrackNames.includes(child.ename)
        ),
      }))
      .filter((match) => match.children?.length > 0) || [];

  const isEventPinned = (e) => {
    const candidates = [e?.exEventId, e?.eventId, e?.id, e?.marketId].filter(Boolean);
    return candidates.some((id) => pinnedEvents.includes(id));
  };

  const allFilteredMatches = [
    ...(cricketMatches || []).filter(isEventPinned),
    ...(tennisMatches || []).filter(isEventPinned),
    ...(soccerMatches || []).filter(isEventPinned),
  ];

  const hasMatches =
    allFilteredMatches.length > 0 ||
    filteredHorseMatches.length > 0 ||
    filteredGreyhoundMatches.length > 0;

  return (
    <div>
      {hasMatches && (
        <div className="!bg-[white] w-full">
          <div
            className="w-full p-1"
            style={{
              background: "linear-gradient(-180deg, #2E4B5E 0%, #243A48 82%)",
            }}
          >
            <h3 className="text-center font-bold text-[12px] text-[white]">
              Multi Markets
            </h3>
          </div>
        </div>
      )}

      {allFilteredMatches.length > 0 && (
        <SportsMatchesList matchesList={allFilteredMatches} />
      )}

      {filteredHorseMatches.length > 0 && (
        <HorseFilteredMatches
          data={filteredHorseMatches}
          activeTab="ALL"
          DisplayName={false}
        />
      )}

      {filteredGreyhoundMatches.length > 0 && (
        <GreyhoundFilteredMatches
          data={filteredGreyhoundMatches}
          activeTab="ALL"
          DisplayName={false}
        />
      )}

      {allFilteredMatches.length === 0 &&
        filteredHorseMatches.length === 0 &&
        filteredGreyhoundMatches.length === 0 && (
          <div className="w-full p-3 sm:p-5 flex justify-center items-start mt-2">
            <div className="w-full max-w-[580px] bg-white border border-[#9fb3be] rounded-[14px] shadow-none overflow-hidden">
              {/* Top Section */}
              <div className="flex items-center px-4 sm:px-5 pt-6 sm:pt-7 pb-5 sm:pb-6">
                <div className="w-8 h-8 flex items-center -ml-2 justify-center shrink-0">
                  <svg
                    className="w-7 h-7 text-[#7e97a7]"
                    viewBox="0 0 40 40"
                    fill="currentColor"
                  >
                    {/* Row 0: 2 small dots */}
                    <circle cx="16" cy="1.5" r="0.9" />
                    <circle cx="24" cy="1.5" r="0.9" />

                    {/* Row 1: 4 medium dots */}
                    <circle cx="7.5" cy="7.5" r="1.8" />
                    <circle cx="16" cy="7.5" r="1.8" />
                    <circle cx="24" cy="7.5" r="1.8" />
                    <circle cx="32.5" cy="7.5" r="1.8" />

                    {/* Row 2: 2 small, 2 medium, 2 large */}
                    <circle cx="1.5" cy="16" r="0.9" />
                    <circle cx="7.5" cy="16" r="1.8" />
                    <circle cx="16" cy="16" r="3.2" />
                    <circle cx="24" cy="16" r="3.2" />
                    <circle cx="32.5" cy="16" r="1.8" />
                    <circle cx="38.5" cy="16" r="0.9" />

                    {/* Row 3: 2 small, 2 medium, 2 large */}
                    <circle cx="1.5" cy="24" r="0.9" />
                    <circle cx="7.5" cy="24" r="1.8" />
                    <circle cx="16" cy="24" r="3.2" />
                    <circle cx="24" cy="24" r="3.2" />
                    <circle cx="32.5" cy="24" r="1.8" />
                    <circle cx="38.5" cy="24" r="0.9" />

                    {/* Row 4: 4 medium dots */}
                    <circle cx="7.5" cy="32.5" r="1.8" />
                    <circle cx="16" cy="32.5" r="1.8" />
                    <circle cx="24" cy="32.5" r="1.8" />
                    <circle cx="32.5" cy="32.5" r="1.8" />

                    {/* Row 5: 2 small dots */}
                    <circle cx="16" cy="38.5" r="0.9" />
                    <circle cx="24" cy="38.5" r="0.9" />
                  </svg>
                </div>

                <h2 className="flex-1 text-[#7e97a7] -mt-1 text-[20px] sm:text-[21.5px] font-light leading-[1.3] text-center m-0">
                  There are currently no followed
                  <br />
                  multi markets.
                </h2>
              </div>

              {/* Divider */}
              <div className="border-t border-[#e2e8ea] mx-3" />

              {/* Bottom Section */}
              <div className="px-4 sm:px-5 pb-4 pt-2  sm:py-5">
                <p className="text-[#7e97a7] text-[16px] sm:text-[18px] font-extralight text-center m-0">
                  Please add some markets from events.
                </p>
              </div>
            </div>
          </div>
        )}
    </div>
  );
};

export default MultiMarkets;