Page({
  data: {
    currentDate: "",
    dateText: "",
    showDatePicker: false,
    signature: "",
    notes: "",
    summary: {},
    workoutCount: 0,
    userProfile: null,
    profileStatus: "已绑定微信用户",
    showEditPanel: false,
    profileForm: {
      nickName: "",
      avatarUrl: ""
    }
  },

  onShow() {
    const app = getApp();
    if (!this.data.currentDate) {
      this.setData({
        currentDate: app.formatDateKey()
      });
    }
    this.refreshPage();
  },

  refreshPage() {
    const app = getApp();
    const state = app.getState();
    const today = app.formatDateKey();
    const currentDate = this.data.currentDate || today;
    const notesByDate = state.notesByDate || {};

    this.setData({
      currentDate,
      dateText: currentDate === today ? "点击切换日期 · 今天" : "点击切换日期",
      signature: state.signature || "",
      notes: notesByDate[currentDate] || "",
      summary: app.getSummary(currentDate),
      workoutCount: app.getSummary(currentDate).workoutCount,
      userProfile: state.userProfile,
      profileName: state.userProfile ? state.userProfile.nickName : "KONG 教练",
      profileDesc: state.userProfile ? "已绑定微信用户" : "增肌 / 减脂 / 体态纠正",
      profileStatus: state.userProfile ? "已绑定微信用户" : "未绑定微信用户",
      profileForm: {
        nickName: state.userProfile ? state.userProfile.nickName : "",
        avatarUrl: state.userProfile ? state.userProfile.avatarUrl : ""
      }
    });
  },

  openDatePicker() {
    this.setData({
      showDatePicker: true
    });
  },

  closeDatePicker() {
    this.setData({
      showDatePicker: false
    });
  },

  handleDateConfirm(event) {
    this.setData({
      currentDate: event.detail.value,
      showDatePicker: false
    });
    this.refreshPage();
  },

  onSignatureInput(event) {
    const app = getApp();
    const state = app.getState();
    state.signature = event.detail.value;
    app.saveState(state);
    this.setData({
      signature: state.signature
    });
  },

  onNotesInput(event) {
    const app = getApp();
    const state = app.getState();
    const currentDate = this.data.currentDate || app.formatDateKey();

    if (!state.notesByDate || typeof state.notesByDate !== "object") {
      state.notesByDate = {};
    }

    state.notesByDate[currentDate] = event.detail.value;
    state.notes = currentDate === app.formatDateKey() ? event.detail.value : (state.notesByDate[app.formatDateKey()] || "");
    app.saveState(state);
    this.setData({
      notes: state.notesByDate[currentDate] || ""
    });
  },

  openProfileModal() {
    const state = getApp().getState();
    this.setData({
      showEditPanel: true,
      profileForm: {
        nickName: state.userProfile ? state.userProfile.nickName : "",
        avatarUrl: state.userProfile ? state.userProfile.avatarUrl : ""
      }
    });
  },

  closeProfileModal() {
    this.setData({
      showEditPanel: false
    });
  },

  handleChooseAvatar(event) {
    this.setData({
      profileForm: {
        ...this.data.profileForm,
        avatarUrl: event.detail.avatarUrl
      }
    });
  },

  handleNicknameInput(event) {
    this.setData({
      profileForm: {
        ...this.data.profileForm,
        nickName: event.detail.value
      }
    });
  },

  saveProfile() {
    const form = this.data.profileForm;
    if (!form.nickName.trim()) {
      wx.showToast({
        title: "请输入昵称",
        icon: "none"
      });
      return;
    }

    const app = getApp();
    const state = app.getState();
    state.userProfile = {
      nickName: form.nickName.trim(),
      avatarUrl: form.avatarUrl || ""
    };
    app.saveState(state);
    this.setData({
      showEditPanel: false
    });
    this.refreshPage();
    wx.showToast({
      title: "已保存",
      icon: "success"
    });
  },

  handleWechatLogin() {
    if (!wx.getUserProfile) {
      wx.showModal({
        title: "当前微信版本不支持",
        content: "当前环境不支持直接拉起微信头像昵称授权，请升级微信后重试。",
        showCancel: false
      });
      return;
    }

    wx.getUserProfile({
      desc: "用于展示你的微信头像和昵称",
      success: (res) => {
        const app = getApp();
        const state = app.getState();
        state.userProfile = {
          nickName: res.userInfo.nickName,
          avatarUrl: res.userInfo.avatarUrl
        };
        app.saveState(state);
        this.refreshPage();
        wx.showToast({
          title: "登录成功",
          icon: "success"
        });
      },
      fail: () => {
        wx.showToast({
          title: "未完成授权",
          icon: "none"
        });
      }
    });
  },

  logoutProfile() {
    const app = getApp();
    const state = app.getState();
    state.userProfile = null;
    app.saveState(state);
    this.refreshPage();
    wx.showToast({
      title: "已退出",
      icon: "success"
    });
  }
});
