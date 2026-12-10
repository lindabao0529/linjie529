/*
 * 学号：24001010529 姓名：林洁 时间：2026-12-08
 * 文件说明：后台管理公共脚本
 *           1) 令牌存取与带令牌的请求封装（401 自动跳回登录页）
 *           2) 左侧导航渲染
 *           3) 通用弹窗、提示条、分页器、时间格式化
 *           约定：所有后台接口前缀 /api/lj_admin，请求头带 Bearer 令牌
 */
(function (ljWindow) {
    'use strict';

    //接口前缀：只用 file:// 直接打开时才补全主机
    var LJ_BASE = location.protocol === 'file:' ? 'http://localhost:8529' : '';
    var LJ_API = LJ_BASE + '/api/lj_admin';
    var LJ_TOKEN_KEY = 'lj_admin_token';
    var LJ_ADMIN_KEY = 'lj_admin_info';

    /* ---------- 令牌 ---------- */
    function ljToken() {
        return localStorage.getItem(LJ_TOKEN_KEY) || '';
    }

    function ljSetToken(ljTk, ljAdmin) {
        localStorage.setItem(LJ_TOKEN_KEY, ljTk);
        localStorage.setItem(LJ_ADMIN_KEY, JSON.stringify(ljAdmin || {}));
    }

    function ljClearToken() {
        localStorage.removeItem(LJ_TOKEN_KEY);
        localStorage.removeItem(LJ_ADMIN_KEY);
    }

    function ljAdmin() {
        try {
            return JSON.parse(localStorage.getItem(LJ_ADMIN_KEY) || '{}');
        } catch (ljE) {
            return {};
        }
    }

    //未登录直接踢回登录页，避免页面空转
    function ljRequireLogin() {
        if (!ljToken()) {
            location.replace('login.html');
            return false;
        }
        return true;
    }

    /* ---------- 请求封装 ---------- */
    /**
     * 函数名：ljFetch
     * 功能：统一请求后台接口，自动带令牌；HTTP 401 或 code 401 时清理登录态并跳登录页
     * 参数：ljPath 形如 '/notes?page=1'，ljOpts 为 fetch 配置
     */
    async function ljFetch(ljPath, ljOpts) {
        var ljOptions = Object.assign({}, ljOpts || {});
        ljOptions.headers = Object.assign({}, ljOptions.headers || {}, {
            'Authorization': 'Bearer ' + ljToken()
        });
        if (ljOptions.body && typeof ljOptions.body !== 'string') {
            ljOptions.headers['Content-Type'] = 'application/json';
            ljOptions.body = JSON.stringify(ljOptions.body);
        }

        var ljRes = await fetch(LJ_API + ljPath, ljOptions);

        if (ljRes.status === 401) {
            ljClearToken();
            location.replace('login.html');
            throw new Error('未登录');
        }

        var ljJson = await ljRes.json();
        if (ljJson && ljJson.code === 401) {
            ljClearToken();
            location.replace('login.html');
            throw new Error('未登录');
        }
        return ljJson;
    }

    /* ---------- 提示条 ---------- */
    function ljToast(ljMsg, ljType) {
        var ljOld = document.querySelector('.lj_admin_toast');
        if (ljOld) ljOld.remove();
        var ljEl = document.createElement('div');
        ljEl.className = 'lj_admin_toast' + (ljType ? ' ' + ljType : '');
        ljEl.textContent = ljMsg;
        document.body.appendChild(ljEl);
        setTimeout(function () { ljEl.remove(); }, 1800);
    }

    /* ---------- 左侧导航 ---------- */
    var LJ_NAV = [
        { key: 'index', text: '仪表盘', href: 'index.html' },
        { key: 'note', text: '笔记管理', href: 'note.html' },
        { key: 'user', text: '用户管理', href: 'user.html' },
        { key: 'comment', text: '评论管理', href: 'comment.html' }
    ];

    /**
     * 函数名：ljRenderSide
     * 功能：渲染左侧导航，ljActive 为当前页标识
     */
    function ljRenderSide(ljActive) {
        var ljSide = document.querySelector('.lj_admin_side');
        if (!ljSide) return;

        ljSide.innerHTML =
            '<div class="lj_admin_brand">仿小红书 <span>后台</span></div>' +
            LJ_NAV.map(function (ljItem) {
                return '<a class="lj_admin_nav_item' + (ljItem.key === ljActive ? ' on' : '') +
                    '" href="' + ljItem.href + '">' + ljItem.text + '</a>';
            }).join('') +
            '<div class="lj_admin_side_bottom">' +
            '当前：' + (ljAdmin().nickname || '管理员') + '<br>' +
            '<a href="../html/index.html" target="_blank">打开前台首页 ↗</a><br>' +
            '<a href="#" id="lj_admin_logout">退出登录</a>' +
            '</div>';

        var ljOut = document.getElementById('lj_admin_logout');
        if (ljOut) {
            ljOut.onclick = function (ljEvent) {
                ljEvent.preventDefault();
                ljClearToken();
                location.replace('login.html');
            };
        }
    }

    /* ---------- 弹窗 ---------- */
    /**
     * 函数名：ljModal
     * 功能：打开一个表单弹窗
     * 参数：ljTitle 标题；ljBodyHtml 表单内容；ljOnOk 点确定时的回调，返回 false 不关闭
     */
    function ljModal(ljTitle, ljBodyHtml, ljOnOk) {
        ljCloseModal();
        var ljMask = document.createElement('div');
        ljMask.className = 'lj_admin_modal_mask';
        ljMask.innerHTML =
            '<div class="lj_admin_modal">' +
            '<h3>' + ljTitle + '</h3>' +
            '<div class="lj_admin_modal_body">' + ljBodyHtml + '</div>' +
            '<div class="lj_admin_modal_foot">' +
            '<button class="lj_admin_btn" id="lj_admin_cancel">取消</button>' +
            '<button class="lj_admin_btn lj_admin_btn--primary" id="lj_admin_ok">确定</button>' +
            '</div></div>';
        document.body.appendChild(ljMask);

        ljMask.querySelector('#lj_admin_cancel').onclick = ljCloseModal;
        ljMask.onclick = function (ljEvent) {
            if (ljEvent.target === ljMask) ljCloseModal();
        };
        ljMask.querySelector('#lj_admin_ok').onclick = async function () {
            var ljOk = true;
            if (typeof ljOnOk === 'function') {
                ljOk = await ljOnOk(ljMask);
            }
            if (ljOk !== false) ljCloseModal();
        };

        var ljFirst = ljMask.querySelector('input, textarea, select');
        if (ljFirst) ljFirst.focus();
        return ljMask;
    }

    function ljCloseModal() {
        var ljOld = document.querySelector('.lj_admin_modal_mask');
        if (ljOld) ljOld.remove();
    }

    /* ---------- 分页器 ---------- */
    /**
     * 函数名：ljPager
     * 功能：渲染分页按钮，ljOnGo 接收目标页码
     */
    function ljPager(ljBox, ljData, ljOnGo) {
        if (!ljBox) return;
        var ljTotal = ljData.total || 0;
        var ljPage = ljData.page || 1;
        var ljTotalPage = ljData.totalPage || 1;

        var ljMax = 5;
        var ljStart = Math.max(1, ljPage - Math.floor(ljMax / 2));
        var ljEnd = Math.min(ljTotalPage, ljStart + ljMax - 1);
        if (ljEnd - ljStart < ljMax - 1) ljStart = Math.max(1, ljEnd - ljMax + 1);

        var ljHtml = '<span>共 ' + ljTotal + ' 条 / ' + ljTotalPage + ' 页</span>';
        ljHtml += '<button data-go="' + (ljPage - 1) + '"' + (ljPage <= 1 ? ' disabled' : '') + '>上一页</button>';
        for (var ljI = ljStart; ljI <= ljEnd; ljI++) {
            ljHtml += '<button data-go="' + ljI + '"' + (ljI === ljPage ? ' class="on"' : '') + '>' + ljI + '</button>';
        }
        ljHtml += '<button data-go="' + (ljPage + 1) + '"' + (ljPage >= ljTotalPage ? ' disabled' : '') + '>下一页</button>';
        ljBox.innerHTML = ljHtml;

        ljBox.querySelectorAll('button[data-go]').forEach(function (ljBtn) {
            ljBtn.onclick = function () {
                var ljGo = parseInt(ljBtn.getAttribute('data-go'), 10);
                if (ljGo >= 1 && ljGo <= ljTotalPage && ljGo !== ljPage) ljOnGo(ljGo);
            };
        });
    }

    /* ---------- 时间格式化 ---------- */
    //表格列宽有限，统一显示成 MM-DD HH:mm，年份在项目内固定为 2026
    function ljTime(ljVal) {
        if (!ljVal) return '-';
        var ljD = new Date(ljVal);
        if (isNaN(ljD.getTime())) return String(ljVal).slice(5, 16);
        var ljPad = function (ljN) { return ljN < 10 ? '0' + ljN : '' + ljN; };
        return ljPad(ljD.getMonth() + 1) + '-' + ljPad(ljD.getDate()) +
            ' ' + ljPad(ljD.getHours()) + ':' + ljPad(ljD.getMinutes());
    }

    //HTML 转义，防止表格内容破坏结构
    function ljEsc(ljStr) {
        return String(ljStr == null ? '' : ljStr)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    ljWindow.lj_admin_lib = {
        api: LJ_API,
        fetch: ljFetch,
        token: ljToken,
        set_token: ljSetToken,
        clear_token: ljClearToken,
        admin: ljAdmin,
        require_login: ljRequireLogin,
        side: ljRenderSide,
        toast: ljToast,
        modal: ljModal,
        close_modal: ljCloseModal,
        pager: ljPager,
        time: ljTime,
        esc: ljEsc
    };
})(window);