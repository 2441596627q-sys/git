function getDaysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

function parseDateKey(value) {
  const [year, month, day] = (value || "").split("-").map((item) => Number(item));
  const now = new Date();
  return {
    year: year || now.getFullYear(),
    month: month || now.getMonth() + 1,
    day: day || now.getDate()
  };
}

Component({
  properties: {
    visible: {
      type: Boolean,
      value: false
    },
    value: {
      type: String,
      value: ""
    }
  },

  data: {
    years: [],
    months: [],
    days: [],
    yearIndex: 0,
    monthIndex: 0,
    dayIndex: 0
  },

  observers: {
    value(value) {
      this.setupPicker(value);
    }
  },

  lifetimes: {
    attached() {
      this.setupPicker(this.data.value);
    }
  },

  methods: {
    setupPicker(value) {
      const parsed = parseDateKey(value);
      const years = [];
      const months = [];
      for (let year = 2000; year <= 2050; year += 1) {
        years.push(year);
      }
      for (let month = 1; month <= 12; month += 1) {
        months.push(month);
      }

      const dayCount = getDaysInMonth(parsed.year, parsed.month);
      const days = [];
      for (let day = 1; day <= dayCount; day += 1) {
        days.push(day);
      }

      this.setData({
        years,
        months,
        days,
        yearIndex: Math.max(years.indexOf(parsed.year), 0),
        monthIndex: parsed.month - 1,
        dayIndex: Math.max(Math.min(parsed.day - 1, dayCount - 1), 0)
      });
    },

    handleColumnChange(event) {
      const [yearIndex, monthIndex, dayIndex] = event.detail.value;
      const year = this.data.years[yearIndex];
      const month = this.data.months[monthIndex];
      const nextDayCount = getDaysInMonth(year, month);
      const nextDays = [];

      for (let day = 1; day <= nextDayCount; day += 1) {
        nextDays.push(day);
      }

      this.setData({
        yearIndex,
        monthIndex,
        days: nextDays,
        dayIndex: Math.min(dayIndex, nextDayCount - 1)
      });
    },

    handleCancel() {
      this.triggerEvent("cancel");
    },

    handleConfirm() {
      const year = this.data.years[this.data.yearIndex];
      const month = `${this.data.months[this.data.monthIndex]}`.padStart(2, "0");
      const day = `${this.data.days[this.data.dayIndex]}`.padStart(2, "0");
      this.triggerEvent("confirm", {
        value: `${year}-${month}-${day}`
      });
    },

    noop() {}
  }
});
