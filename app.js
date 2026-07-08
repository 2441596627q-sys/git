function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function toPositiveNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseWeightValue(value, fallback = 20) {
  if (typeof value === "number" && value > 0) {
    return value;
  }
  const matched = `${value || ""}`.match(/\d+(\.\d+)?/);
  return matched ? Number(matched[0]) : fallback;
}

function normalizeWorkout(workout) {
  const groups = Array.isArray(workout.groups) && workout.groups.length
    ? workout.groups.map((group) => ({
      weight: toPositiveNumber(group.weight, parseWeightValue(group.weight, 20)),
      reps: toPositiveNumber(group.reps, Number(group.reps) || 10)
    }))
    : Array.from({ length: Math.max(Number(workout.sets) || 1, 1) }, () => ({
      weight: parseWeightValue(workout.weight, 20),
      reps: toPositiveNumber(workout.reps, Number(workout.reps) || 10)
    }));

  const firstGroup = groups[0] || { weight: 20, reps: 10 };

  return {
    ...workout,
    description: workout.description || "",
    groups,
    sets: groups.length,
    reps: `${firstGroup.reps}次`,
    weight: `${firstGroup.weight}kg`,
    calories: Number(workout.calories) || ((Number(workout.minutes) || 0) * 10)
  };
}

function formatDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createDefaultState() {
  const today = formatDateKey();
  return {
    userProfile: null,
    signature: "",
    notes: "",
    notesByDate: {},
    shortcuts: [
      { id: 1, title: "训练计划", desc: "查看动作", url: "/pages/plan/index" },
      { id: 2, title: "饮食记录", desc: "餐次管理", url: "/pages/meals/index" },
      { id: 3, title: "我的", desc: "教练资料", url: "/pages/profile/index" }
    ],
    workoutsByDate: {
      [today]: [
        {
          id: 1,
          name: "杠铃卧推",
          description: "重点控制离心节奏，推起时保持肩胛稳定。",
          groups: [{ weight: 80, reps: 10 }, { weight: 80, reps: 9 }, { weight: 75, reps: 10 }, { weight: 75, reps: 8 }],
          minutes: 18,
          calories: 180,
          done: true
        },
        {
          id: 2,
          name: "杠铃划船",
          description: "躯干保持稳定，手肘向后拉至髋部附近。",
          groups: [{ weight: 80, reps: 10 }, { weight: 80, reps: 9 }, { weight: 75, reps: 10 }, { weight: 75, reps: 8 }],
          minutes: 16,
          calories: 160,
          done: true
        },
        {
          id: 3,
          name: "哑铃肩推",
          description: "核心收紧，避免腰部代偿。",
          groups: [{ weight: 24, reps: 12 }, { weight: 24, reps: 10 }, { weight: 22, reps: 12 }],
          minutes: 12,
          calories: 120,
          done: false
        }
      ]
    },
    mealsByDate: {
      [today]: [
        { id: 1, type: "早餐", time: "07:30", name: "燕麦碗 + 鸡蛋 + 蓝莓", calories: 480, carbs: 62, protein: 28, fat: 12 },
        { id: 2, type: "午餐", time: "12:30", name: "鸡胸肉 + 糙米 + 西兰花", calories: 680, carbs: 78, protein: 46, fat: 18 },
        { id: 3, type: "晚餐", time: "18:30", name: "三文鱼 + 红薯 + 芦笋", calories: 420, carbs: 40, protein: 34, fat: 14 }
      ]
    }
  };
}

function normalizeState(rawState) {
  const nextState = createDefaultState();
  const today = formatDateKey();
  if (!rawState) {
    return nextState;
  }

  if (rawState.userProfile) {
    nextState.userProfile = rawState.userProfile;
  }

  if (typeof rawState.notes === "string") {
    nextState.notes = rawState.notes;
  }

  if (rawState.notesByDate && typeof rawState.notesByDate === "object") {
    nextState.notesByDate = rawState.notesByDate;
  } else if (typeof rawState.notes === "string" && rawState.notes.trim()) {
    nextState.notesByDate = {
      [today]: rawState.notes
    };
  }

  if (typeof nextState.notesByDate[today] === "string") {
    nextState.notes = nextState.notesByDate[today];
  }

  if (typeof rawState.signature === "string") {
    nextState.signature = rawState.signature;
  }

  if (Array.isArray(rawState.shortcuts) && rawState.shortcuts.length) {
    nextState.shortcuts = rawState.shortcuts;
  }

  if (rawState.workoutsByDate && typeof rawState.workoutsByDate === "object") {
    nextState.workoutsByDate = rawState.workoutsByDate;
  } else if (Array.isArray(rawState.workouts)) {
    nextState.workoutsByDate = {
      [formatDateKey()]: rawState.workouts
    };
  }

  if (rawState.mealsByDate && typeof rawState.mealsByDate === "object") {
    nextState.mealsByDate = rawState.mealsByDate;
  } else if (Array.isArray(rawState.meals)) {
    nextState.mealsByDate = {
      [formatDateKey()]: rawState.meals
    };
  }

  return nextState;
}

function normalizeWorkoutsByDate(workoutsByDate) {
  const next = {};
  Object.keys(workoutsByDate || {}).forEach((dateKey) => {
    next[dateKey] = (workoutsByDate[dateKey] || []).map((workout) => normalizeWorkout(workout));
  });
  return next;
}

App({
  globalData: {
    state: null
  },

  onLaunch() {
    const state = wx.getStorageSync("fitcoach-mini-state");
    this.globalData.state = normalizeState(state);
    this.globalData.state.workoutsByDate = normalizeWorkoutsByDate(this.globalData.state.workoutsByDate);
    this.saveState(this.globalData.state);
  },

  formatDateKey,

  shiftDate(dateKey, offset) {
    const date = new Date(`${dateKey}T00:00:00`);
    date.setDate(date.getDate() + offset);
    return formatDateKey(date);
  },

  getState() {
    return this.globalData.state;
  },

  isLoggedIn() {
    return Boolean(this.globalData.state && this.globalData.state.userProfile);
  },

  saveState(nextState) {
    this.globalData.state = clone(nextState);
    wx.setStorageSync("fitcoach-mini-state", this.globalData.state);
  },

  getEntries(bucketName, dateKey) {
    const bucket = this.globalData.state[bucketName] || {};
    return clone(bucket[dateKey] || []);
  },

  saveEntries(bucketName, dateKey, entries) {
    const state = clone(this.globalData.state);
    if (!state[bucketName]) {
      state[bucketName] = {};
    }

    if (!entries.length) {
      delete state[bucketName][dateKey];
    } else {
      state[bucketName][dateKey] = entries;
    }

    this.saveState(state);
  },

  getSummary(dateKey = formatDateKey()) {
    const workouts = this.getEntries("workoutsByDate", dateKey);
    const meals = this.getEntries("mealsByDate", dateKey);
    const totalCalories = meals.reduce((sum, meal) => sum + meal.calories, 0);
    const totalProtein = meals.reduce((sum, meal) => sum + meal.protein, 0);
    const totalCarbs = meals.reduce((sum, meal) => sum + meal.carbs, 0);
    const totalFat = meals.reduce((sum, meal) => sum + meal.fat, 0);
    const totalMinutes = workouts.reduce((sum, workout) => sum + workout.minutes, 0);
    const completedWorkouts = workouts.filter((workout) => workout.done).length;
    const totalBurnedCalories = workouts
      .filter((workout) => workout.done)
      .reduce((sum, workout) => sum + (Number(workout.calories) || 0), 0);

    return {
      totalCalories,
      totalBurnedCalories,
      totalNetCalories: totalCalories - totalBurnedCalories,
      totalProtein,
      totalCarbs,
      totalFat,
      totalMinutes,
      completedWorkouts,
      mealCount: meals.length,
      workoutCount: workouts.length
    };
  }
});
