import * as assistantModel from "./models/assistant.model.js";
import {
  getAllBookinglists,
  getTimeslotById,
  checkExistingTimeslot,
  getTimeslotsByAssistant,
  getStudentsBookinglists,
  unbookTimeslotBySlotID,
  getAllBookingListsWithTimeslots,
  createTimeslot as createTimeslotRecord,
  createBookingList as createBookingListRecord,
  deleteTimeslot as deleteTimeslotRecord,
  reserveTimeslot as reserveTimeslotRecord,
  bookTimeslot as bookTimeslotRecord,
  unreserveTimeslot as unreserveTimeslotRecord,
  updateEditedTimeslot as updateEditedTimeslotRecord,
} from "./models/timeslot.model.js";

class Model {
  constructor() {
    this.io = undefined;
    // Store the last known time-based status for each booking list that was visible.
    // { listId: { isVisible: true, isBookingActive: bool, isCancellationPastDeadline: bool } }
    this.lastKnownListStatuses = {};
    this.intervalCheck = null;
  }

  /**
   * Initialize the model after its creation.
   * @param {SocketIO.Server} io - The socket.io server instance.
   */
  init(io) {
    this.io = io;
    // Start the periodic check for time-based status changes
    // Check every minute
    this.intervalCheck = setInterval(this.checkAndEmitTimeBasedStatus.bind(this), 60 * 1000);
  }

  // New method to check time-based statuses and emit socket events
  async checkAndEmitTimeBasedStatus() {
    console.log("Backend: Checking for time-based status changes...");
    try {
      // This will only return lists that are currently visible due to the filter in timeslot.model.js
      const currentlyVisibleBookinglists = await getAllBookinglists();

      let statusChanged = false;
      const newLastKnownListStatuses = {}; // This will store the statuses for currently visible lists

      // Create a Set of IDs for quick lookup of currently visible lists
      const currentVisibleListIds = new Set(currentlyVisibleBookinglists.map(list => list.id));

      // 1. Detect lists that were previously visible but are no longer in the current result set
      // (This implies their `isVisible` status turned false and they were filtered out)
      for (const listIdStr in this.lastKnownListStatuses) {
        const listId = parseInt(listIdStr); // Convert key to number for comparison with Set
        const previousStatus = this.lastKnownListStatuses[listIdStr];

        // If the list was previously known and visible, but is NOT in the current visible list
        // and it was then previously visible.
        if (previousStatus.isVisible === true && !currentVisibleListIds.has(listId)) {
          console.log(`Backend: List ID ${listId} (previously visible) is no longer in current visible lists. Inferring isVisible: false.`);
          statusChanged = true;
        }
      }

      // 2. Detect status changes among the currently visible lists and populate newLastKnownListStatuses
      for (const list of currentlyVisibleBookinglists) {
        const listId = list.id;
        const currentIsVisible = list.isVisible;
        const currentBookingActive = list.isBookingActive;
        const currentCancellationPastDeadline = list.isCancellationPastDeadline;

        const previousStatus = this.lastKnownListStatuses[listId];

        // Check if any of the relevant statuses have changed for currently visible lists
        // isVisible will always be true, so we primarily look for booking/cancellation changes here
        if (!previousStatus ||
            // The disappearance check above handles the true -> false transition.
            previousStatus.isBookingActive !== currentBookingActive ||
            previousStatus.isCancellationPastDeadline !== currentCancellationPastDeadline)
        {
          statusChanged = true;
          console.log(`Backend: Status change detected for list ${list.name} (ID: ${listId}).`);
        }

        // Add to the new set of known statuses (only the currently visible ones)
        newLastKnownListStatuses[listId] = {
          isVisible: currentIsVisible, // Will be true
          isBookingActive: currentBookingActive,
          isCancellationPastDeadline: currentCancellationPastDeadline
        };
      }

      // If any status has changed (including lists becoming invisible), update the stored statuses and emit
      if (statusChanged) {
        this.lastKnownListStatuses = newLastKnownListStatuses; // Update to reflect only current visible lists
        if (this.io) {
          console.log("Backend: Emitting 'timeBasedStatusChanged' event.");
          this.io.emit("timeBasedStatusChanged"); // Emit a generic event
        }
      }

    } catch (error) {
      console.error("Backend: Error checking time-based status:", error);
    }
  }

  // Clear the interval when the application is shutting down (e.g., SIGINT, SIGTERM)
  cleanup() {
    if (this.intervalCheck) {
      clearInterval(this.intervalCheck);
      console.log("Backend: Time-based status check interval cleared.");
    }
  }

  // =======================================================================
  // ASSISTANT-RELATED METHODS
  // =======================================================================
  async findAssistantByName(name) {
    return await assistantModel.findAssistantByName(name);
  }

  async findAssistantById(id) {
    return await assistantModel.findAssistantById(id);
  }

  async createAssistant(name, plainPassword) {
    const newId = await assistantModel.createAssistant(name, plainPassword);
    return { id: newId, name };
  }

  async verifyPassword(name, plainPassword) {
    return await assistantModel.verifyPassword(name, plainPassword);
  }

  async pairStudentsInGroup(studentId,coStudentId,groupNumber){
    return await assistantModel.pairStudentsInGroup(studentId,coStudentId,groupNumber);
  }

  async findGroupMembers(groupnummer){
    return await assistantModel.findGroupMembers(groupnummer);
  }

  // =======================================================================
  // TIMESLOT-RELATED METHODS
  // =======================================================================
  async fetchStudentsBookingLists(studentName){
    const lists = await getStudentsBookinglists(studentName);
    // Initialize lastKnownListStatuses if it's empty after the first fetch.
    // It will store only the visible lists' statuses.
    if (Object.keys(this.lastKnownListStatuses).length === 0 && lists.length > 0) {
        for (const list of lists) {
            this.lastKnownListStatuses[list.id] = {
                isVisible: list.isVisible, 
                isBookingActive: list.isBookingActive,
                isCancellationPastDeadline: list.isCancellationPastDeadline
            };
        }
    }
    return lists;
  }

  async fetchAllBookinglists() {
    const lists = await getAllBookinglists();

    // Initialize lastKnownListStatuses if it's empty after the first fetch.
    // It will store only the visible lists' statuses.
    if (Object.keys(this.lastKnownListStatuses).length === 0 && lists.length > 0) {
        for (const list of lists) {
            this.lastKnownListStatuses[list.id] = {
                isVisible: list.isVisible,
                isBookingActive: list.isBookingActive,
                isCancellationPastDeadline: list.isCancellationPastDeadline
            };
        }
    }
    return lists;
  }

  async getTimeslotById(id) {
    return await getTimeslotById(id);
  }

  async checkExistingTimeslot(assistantId,bookinglistID,time,location){
    return await checkExistingTimeslot(assistantId,bookinglistID,time,location);
  }

  async getTimeslotsByAssistant(assistantId) {
    return await getTimeslotsByAssistant(assistantId);
  }

  async getAllBookingListsWithTimeslots(assistantId){
    return await getAllBookingListsWithTimeslots(assistantId);
  }

  async createTimeslot(assistantId,bookingListId, time,location) {
    const slot = await createTimeslotRecord(assistantId,bookingListId, time,location);
    if (this.io) {
      this.io.emit("timeslotCreated", slot);
    }
    return slot;
  }

  async createBookingList(assistantId,name,date,location,startTime,endTime,duration,bookingStart,bookingEnd,visibleStart,visibleEnd,cancelDeadline,examType
    ){
      const createdBookinglist = await createBookingListRecord(assistantId,name,date,location,startTime,endTime,duration,bookingStart,bookingEnd,visibleStart,visibleEnd,cancelDeadline,examType);
      if(this.io){
        this.io.emit("bookinglistCreated",createdBookinglist);
        this.checkAndEmitTimeBasedStatus();
      }
      return createdBookinglist;
    };


  async deleteTimeslot(slotId,time,bookedBy) { 
    try {
      await deleteTimeslotRecord(slotId); 
      if (this.io) {
        this.io.emit("timeslotDeleted", { message: `${time} which has been booked by ${bookedBy} has been cancelled!`, id: slotId });
      }
      return { success: true, message: "Timeslot deleted successfully." };
    } catch (error) {
      console.error("Error deleting timeslot:", error);
      throw new Error("Failed to delete timeslot.");
    }
  }

  async reserveTimeslot(slotId, socketID) {
    const slot = await reserveTimeslotRecord(slotId, socketID);
    if (this.io) {
      this.io.emit("timeslotReserved", slot);
    }
    return slot;
  }

  async bookTimeslot(slotId, studentName) {
    const slot = await bookTimeslotRecord(slotId, studentName);
    if (this.io) {
      this.io.emit("timeslotBooked", slot);
    }
    return slot;
  }

  async unbookTimeslotBySlotID(slotId,studentName){
    const slot = await unbookTimeslotBySlotID(slotId,studentName);
    if(this.io){
      this.io.emit("cancelledTimeslot",slot);
    }
    return slot;
  }

  async unreserveTimeslot(slotId) {
    const slot = await unreserveTimeslotRecord(slotId);
    if (this.io) {
      this.io.emit("timeslotUnreserved", slot);
    }
    return slot;
  }

  async updateEditedTimeslot(timeslotID, time,location){
    const slot = await updateEditedTimeslotRecord(timeslotID,time,location);
    if(this.io){
      this.io.emit("editedtimeslotUpdated", slot);
    }
    return slot;
  }
}

// Export a single instance of the Model
const appModel = new Model();
export default appModel;

// Add cleanup for graceful shutdown
process.on('SIGINT', () => {
    console.log('SIGINT received. Cleaning up...');
    appModel.cleanup();
    process.exit(0);
});
process.on('SIGTERM', () => {
    console.log('SIGTERM received. Cleaning up...');
    appModel.cleanup();
    process.exit(0);
});