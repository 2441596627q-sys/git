Page({
  data: {
    todayDate: "",
    todayWeek: "",
    summary: {},
    ringSummary: {},
    avatarUrl: "",
    showLoginMask: false,
    showOverviewLoading: true,
    showChartLoading: true,
    showDatePicker: false,
    displayName: "KONG 教练",
    selectedDate: "",
    selectedDateText: "",
    activeTooltip: null,
    chartMetrics: null,
    energyCard: {
      status: "热量平衡",
      statusClass: "balance",
      totalNetCalories: 0,
      totalCalories: 0,
      totalBurnedCalories: 0
    }
  },

  onShow() {
    const app = getApp();
    if (!this.data.selectedDate) {
      this.setData({
        selectedDate: app.formatDateKey()
      });
    }
    this.refreshPage();
  },

  refreshPage() {
    const app = getApp();
    const state = app.getState();
    const todaySummary = app.getSummary();
    const selectedDate = this.data.selectedDate || app.formatDateKey();
    const ringSummary = app.getSummary(selectedDate);
    const now = new Date();
    const energyCard = {
      ...ringSummary,
      status: ringSummary.totalNetCalories > 0 ? "热量盈余" : (ringSummary.totalNetCalories < 0 ? "热量赤字" : "热量平衡"),
      statusClass: ringSummary.totalNetCalories > 0 ? "surplus" : (ringSummary.totalNetCalories < 0 ? "deficit" : "balance")
    };

    this.setData({
      showOverviewLoading: true,
      showChartLoading: true
    });

    if (this.loadingTimer) {
      clearTimeout(this.loadingTimer);
    }
    if (this.chartTimer) {
      clearTimeout(this.chartTimer);
    }

    this.setData({
      todayDate: now.toLocaleDateString("zh-CN", {
        year: "numeric",
        month: "long",
        day: "numeric"
      }),
      todayWeek: now.toLocaleDateString("zh-CN", { weekday: "long" }),
      showLoginMask: !app.isLoggedIn(),
      displayName: state.userProfile ? state.userProfile.nickName : "KONG 教练",
      avatarUrl: state.userProfile ? state.userProfile.avatarUrl : "",
      selectedDate,
      selectedDateText: selectedDate === app.formatDateKey() ? "点击切换日期 · 今天" : "点击切换日期",
      activeTooltip: null,
      chartMetrics: null
    });

    this.loadingTimer = setTimeout(() => {
      this.setData({
        summary: todaySummary,
        showOverviewLoading: false
      });
    }, 120);

    this.chartTimer = setTimeout(() => {
      this.setData({
        ringSummary,
        energyCard,
        showChartLoading: false,
        chartMetrics: null
      });
      this.drawCalorieChart(ringSummary);
    }, 120);
  },

  closeLoginMask() {
    this.setData({ showLoginMask: false });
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
      selectedDate: event.detail.value,
      showDatePicker: false
    });
    this.refreshPage();
  },

  drawCalorieChart(summary) {
    wx.nextTick(() => {
      const query = wx.createSelectorQuery().in(this);
      query.select("#calorieCanvas").fields({ node: true, size: true }).exec((res) => {
        const canvasData = res && res[0];
        if (!canvasData || !canvasData.node) return;
        const canvas = canvasData.node;
        const ctx = canvas.getContext("2d");
        const dpr = wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : 2;
        const width = canvasData.width;
        const height = canvasData.height;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, width, height);

        const centerX = width / 2;
        const centerY = height / 2;
        const size = Math.min(width, height);
        const outerLine = Math.max(size * 0.11, 14);
        const innerLine = Math.max(size * 0.11, 14);
        const outerRadius = (size / 2) - outerLine - 6;
        const innerRadius = outerRadius - outerLine - 22;
        const maxValue = Math.max(summary.totalCalories, summary.totalBurnedCalories, 2400);
        const intakeRatio = maxValue ? summary.totalCalories / maxValue : 0;
        const burnRatio = maxValue ? summary.totalBurnedCalories / maxValue : 0;
        const startAngle = -Math.PI / 2;

        this.setData({
          chartMetrics: {
            centerX,
            centerY,
            outerInner: outerRadius - outerLine / 2,
            outerOuter: outerRadius + outerLine / 2,
            innerInner: innerRadius - innerLine / 2,
            innerOuter: innerRadius + innerLine / 2
          }
        });

        ctx.lineCap = "round";

        const drawTrack = (radius, lineWidth, color) => {
          ctx.beginPath();
          ctx.strokeStyle = color;
          ctx.lineWidth = lineWidth;
          ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
          ctx.stroke();
        };

        const drawArc = (radius, lineWidth, color, ratio) => {
          if (ratio <= 0) return;
          ctx.beginPath();
          ctx.strokeStyle = color;
          ctx.lineWidth = lineWidth;
          ctx.arc(centerX, centerY, radius, startAngle, startAngle + Math.PI * 2 * Math.min(ratio, 1));
          ctx.stroke();
        };

        drawTrack(outerRadius, outerLine, "#efe8e0");
        drawTrack(innerRadius, innerLine, "#f2ece5");

        if (summary.totalCalories === 0 && summary.totalBurnedCalories === 0) {
          drawArc(outerRadius, outerLine, "#d7d0c9", 1);
          drawArc(innerRadius, innerLine, "#cfc7bf", 1);
          return;
        }

        drawArc(outerRadius, outerLine, "#ff7a3c", intakeRatio);
        drawArc(innerRadius, innerLine, "#1e1a17", burnRatio);
      });
    });
  },

  handleChartTap(event) {
    const { x, y } = event.detail;
    const metrics = this.data.chartMetrics;
    if (!metrics) {
      return;
    }
    const centerX = metrics.centerX;
    const centerY = metrics.centerY;
    const dx = x - centerX;
    const dy = y - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const ringSummary = this.data.ringSummary;

    if (distance >= metrics.outerInner && distance <= metrics.outerOuter) {
      this.setData({
        activeTooltip: {
          title: "饮食摄入",
          value: ringSummary.totalCalories || 0
        }
      });
      return;
    }

    if (distance >= metrics.innerInner && distance <= metrics.innerOuter) {
      this.setData({
        activeTooltip: {
          title: "运动消耗",
          value: ringSummary.totalBurnedCalories || 0
        }
      });
      return;
    }

    this.setData({
      activeTooltip: null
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

  onUnload() {
    if (this.loadingTimer) {
      clearTimeout(this.loadingTimer);
    }
    if (this.chartTimer) {
      clearTimeout(this.chartTimer);
    }
  }
});
