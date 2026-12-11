import { Router } from "express";
import { Event } from "../models/Event.js";
import { Registration } from "../models/Registration.js";

export const dashboardRouter = Router();

const CARD_FIELDS = "name description slug status category startsAt endsAt mode venue bannerUrl registeredCount maxRegistrations takenDown registrationClosed";

dashboardRouter.get("/", async (req, res) => {
  const organization = req.organization._id;
  const now = new Date();

  // Independent queries run in parallel.
  const [totalEvents, activeEvents, totalRegistrations, upcoming, past, recent] = await Promise.all([
    Event.countDocuments({ organization }),
    Event.countDocuments({ organization, status: "published", takenDown: false, endsAt: { $gte: now } }),
    Registration.countDocuments({ organization }),
    Event.find({ organization, endsAt: { $gte: now } }).sort({ startsAt: 1 }).limit(6).select(CARD_FIELDS),
    Event.find({ organization, endsAt: { $lt: now } }).sort({ startsAt: -1 }).limit(6).select(CARD_FIELDS),
    Registration.find({ organization })
      .sort({ createdAt: -1 })
      .limit(8)
      .select("registrationId name email ticketName createdAt event")
      .populate("event", "name"),
  ]);

  res.json({ stats: { totalEvents, activeEvents, totalRegistrations }, upcoming, past, recent });
});
