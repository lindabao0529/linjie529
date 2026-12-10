/*
 * 学号：24001010529 姓名：林洁
 * 文件：lj_pages.js
 * 说明：新增页面的公共脚本库，挂在 window.lj_lib 上，供 list / topic / my-notes 等页面复用
 *       1) lj_toast       轻提示
 *       2) lj_fetch_notes 调用 GET /api/lj_notes（支持分类、关键词、分页）
 *       3) lj_card_html   生成一张笔记卡片 HTML
 *       4) lj_esc         转义用户内容，防 XSS
 *       5) lj_footer      输出统一页脚
 * 时间：2026-12-07
 */
(function () {
    'use strict';

    /* 本地端口兜底：用 file:// 直接打开时也能请求到后端 */
    var LJ_API = window.location.protocol === 'file:' ? 'http://localhost:8529' : '';

    /* ---------- 1. 轻提示 ---------- */
    var lj_timer = null;
    function lj_toast(lj_msg) {
        var lj_el = document.getElementById('lj_pg_toast');
        if (!lj_el) {
            lj_el = document.createElement('div');
            lj_el.id = 'lj_pg_toast';
            lj_el.className = 'lj_pg_toast';
            document.body.appendChild(lj_el);
        }
        lj_el.textContent = lj_msg;
        lj_el.style.display = 'block';
        clearTimeout(lj_timer);
        lj_timer = setTimeout(function () { lj_el.style.display = 'none'; }, 1800);
        console.log('[提示] ' + lj_msg);
    }

    /* ---------- 2. 请求笔记列表 ---------- */
    function lj_fetch_notes(lj_opt) {
        var lj_o = lj_opt || {};
        var lj_qs = [];
        if (lj_o.category && lj_o.category !== '全部') {
            lj_qs.push('category=' + encodeURIComponent(lj_o.category));
        }
        if (lj_o.keyword) {
            lj_qs.push('keyword=' + encodeURIComponent(lj_o.keyword));
        }
        lj_qs.push('page=' + (lj_o.page || 1));
        lj_qs.push('pageSize=' + (lj_o.pageSize || 9));

        var lj_url = LJ_API + '/api/lj_notes?' + lj_qs.join('&');
        console.log('请求列表接口：' + lj_url);

        return fetch(lj_url)
            .then(function (lj_r) { return lj_r.json(); })
            .then(function (lj_res) {
                if (lj_res.code !== 0) throw new Error(lj_res.msg || '接口返回失败');
                return lj_res.data;
            });
    }

    /* ---------- 3. 转义 ---------- */
    function lj_esc(lj_str) {
        return String(lj_str === undefined || lj_str === null ? '' : lj_str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /* ---------- 4. 卡片 HTML ---------- */
    function lj_card_html(lj_note) {
        var lj_img = lj_note.img || '../img/note1.jpg';
        if (lj_img.charAt(0) === '/') lj_img = LJ_API + lj_img;
        var lj_avatar = lj_note.avatar || '../img/avatar1.jpg';
        if (lj_avatar.charAt(0) === '/') lj_avatar = LJ_API + lj_avatar;
        return ''
            + '<div class="lj_pg_card" onclick="location.href=\'detail.html?id=' + lj_note.id + '\'">'
            + '  <img class="lj_pg_card_img" src="' + lj_esc(lj_img) + '" alt="' + lj_esc(lj_note.title) + '">'
            + '  <div class="lj_pg_card_body">'
            + '    <div class="lj_pg_card_title">' + lj_esc(lj_note.title) + '</div>'
            + '    <div class="lj_pg_card_meta">'
            + '      <img class="lj_pg_card_avatar" src="' + lj_esc(lj_avatar) + '" alt="头像">'
            + '      <span>' + lj_esc(lj_note.author) + '</span>'
            + '      <span class="lj_pg_card_like">♡ ' + (lj_note.likeNum || 0) + '</span>'
            + '    </div>'
            + '  </div>'
            + '</div>';
    }

    /* ---------- 5. 统一页脚 ---------- */
    function lj_footer(lj_el) {
        if (!lj_el) return;
        lj_el.innerHTML = '<b>仿小红书 · 高级网页设计I 三级项目</b><br>'
            + '学号 24001010529　林洁　© 2026'
            + '<br>本地 Node.js + MySQL 接口 · 全站资源本地化';
    }

    window.lj_lib = {
        api: LJ_API,
        toast: lj_toast,
        fetch_notes: lj_fetch_notes,
        card_html: lj_card_html,
        esc: lj_esc,
        footer: lj_footer
    };
})();