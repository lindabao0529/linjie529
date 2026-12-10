/**
 * 姓名：林洁 | 学号：24001010529
 * 文件说明：前台登录态工具（页面守卫 + 轻提示 + 带令牌请求 + 退出登录）
 *           浏览类页面（首页、详情、搜索、市集、栏目）不拦截；
 *           发布、我的、消息、通知、设置、创作者中心、收藏需要登录。
 *           令牌由 /api/lj_user/login、/api/lj_user/login_sms、/api/lj_user/register 下发，
 *           前端只做两层事：没令牌就别进页面；请求时把令牌放进 Authorization 头。
 */
(function (window, document) {
    'use strict';

    var LJ_TOKEN_KEY = 'lj_token';
    var LJ_USER_KEY = 'lj_user';
    var LJ_LOGIN_PAGE = 'login-phone.html';

    // 读取本地令牌
    function lj_get_token() {
        try { return localStorage.getItem(LJ_TOKEN_KEY) || ''; } catch (lj_err) { return ''; }
    }

    // 解析令牌载荷（base64url 段转 JSON），结构不对返回 null
    function lj_decode_payload(lj_t) {
        try {
            var lj_b64 = String(lj_t).split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
            while (lj_b64.length % 4) lj_b64 += '=';
            return JSON.parse(decodeURIComponent(escape(atob(lj_b64))));
        } catch (lj_err) {
            return null;
        }
    }

    // 是否已登录：本地有令牌、结构合法、且未过期；过期自动清掉登录态
    function lj_is_login() {
        var lj_t = lj_get_token();
        if (!lj_t) return false;

        var lj_p = lj_decode_payload(lj_t);
        if (!lj_p) return false;                       // 令牌格式不对，按未登录处理

        if (!lj_p.exp || lj_p.exp < Date.now()) {       // 已过期：清本地令牌与用户信息
            try {
                localStorage.removeItem(LJ_TOKEN_KEY);
                localStorage.removeItem(LJ_USER_KEY);
            } catch (lj_err) {}
            return false;
        }
        return true;
    }

    // 生成带回跳地址的登录页链接
    function lj_login_url() {
        var lj_file = location.pathname.split('/').pop() || 'index.html';
        var lj_back = lj_file + location.search;
        return LJ_LOGIN_PAGE + '?redirect=' + encodeURIComponent(lj_back);
    }

    // 跳到登录页（replace 不留历史，避免登录后又退回受保护页面）
    function lj_need_login() {
        location.replace(lj_login_url());
        return false;
    }

    // 页面守卫：未登录直接跳登录页
    function lj_guard() {
        if (lj_is_login()) return true;
        return lj_need_login();
    }

    // 居中轻提示
    function lj_toast(lj_msg) {
        var lj_box = document.getElementById('lj_auth_toast');
        if (!lj_box) {
            lj_box = document.createElement('div');
            lj_box.id = 'lj_auth_toast';
            lj_box.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);' +
                'background:rgba(0,0,0,.82);color:#fff;font-size:13px;line-height:1.6;padding:10px 16px;' +
                'border-radius:8px;z-index:9999;opacity:0;transition:opacity .2s;pointer-events:none;' +
                'max-width:70%;text-align:center;';
            document.body.appendChild(lj_box);
        }
        lj_box.textContent = lj_msg;
        lj_box.style.opacity = '1';
        clearTimeout(lj_box.__lj_timer);
        lj_box.__lj_timer = setTimeout(function () { lj_box.style.opacity = '0'; }, 1800);
    }

    // 请求头：有令牌就带 Authorization，供上传 / 发布等受保护接口使用
    function lj_auth_header() {
        var lj_t = lj_get_token();
        return lj_t ? { Authorization: 'Bearer ' + lj_t } : {};
    }

    // 带令牌的 fetch：401 时清令牌并回登录页
    function lj_fetch(lj_url, lj_options) {
        var lj_opt = lj_options || {};
        var lj_headers = lj_opt.headers || {};
        var lj_t = lj_get_token();
        if (lj_t) lj_headers.Authorization = 'Bearer ' + lj_t;
        lj_opt.headers = lj_headers;

        return fetch(lj_url, lj_opt).then(function (lj_res) {
            if (lj_res.status === 401) {
                try { localStorage.removeItem(LJ_TOKEN_KEY); } catch (lj_err) {}
                lj_toast('登录已失效，请重新登录');
                setTimeout(function () { location.replace(lj_login_url()); }, 900);
            }
            return lj_res;
        });
    }

    // 退出登录：清本地令牌并回首页（退出后仍可正常浏览首页、详情、搜索、市集）
    function lj_logout() {
        try {
            localStorage.removeItem(LJ_TOKEN_KEY);
            localStorage.removeItem(LJ_USER_KEY);
        } catch (lj_err) {}
        location.replace('index.html');
    }

    // 登录成功后回跳：优先用 ?redirect=，否则回首页
    function lj_back_after_login() {
        var lj_q = new URLSearchParams(location.search);
        var lj_to = lj_q.get('redirect');
        if (lj_to) {
            try { lj_to = decodeURIComponent(lj_to); } catch (lj_err) {}
            if (lj_to && lj_to.indexOf('//') !== 0) {
                location.replace(lj_to);
                return;
            }
        }
        location.replace('index.html');
    }

    window.LJ_AUTH = {
        token: lj_get_token,
        isLogin: lj_is_login,
        guard: lj_guard,
        needLogin: lj_need_login,
        toast: lj_toast,
        header: lj_auth_header,
        fetch: lj_fetch,
        logout: lj_logout,
        back: lj_back_after_login
    };

    // 同时挂到全局，页面里可直接 lj_guard() / lj_toast()
    window.lj_is_login = lj_is_login;
    window.lj_guard = lj_guard;
    window.lj_need_login = lj_need_login;
    window.lj_toast = lj_toast;
})(window, document);