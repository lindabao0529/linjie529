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
    /* 部署在 GitHub Pages / Gitee Pages 这类纯静态平台时没有 Node 后端，接口必然 404；
       这里提前判定为无接口，页面直接用本地示例数据，不发请求，控制台就不会出现 404 */
    var LJ_NO_API = /\.(github\.io|gitee\.io)$/i.test(location.hostname);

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

    /* ---------- 1.5 接口不可用时的本地兜底数据 ---------- */
    // 用于 GitHub Pages 等纯静态环境、后端未启动、断网：页面照常出内容，不空白
    var LJ_DEMO_NOTES = [
        { id: 1, title: '泡泡玛特招聘啦！薪资6k起', content: '大连门店招店员，五险一金，喜欢小玩具的可以冲', img: '../img/note1.jpg', avatar: '../img/avatar1.jpg', author: '小鹿乱撞', category: '校园', likeNum: 1868 },
        { id: 2, title: '秋冬显白奶咖色', content: '美甲秋冬显白奶咖色，短甲也能做，做完手白一个度，特别显气色', img: '../img/note2.jpg', avatar: '../img/avatar2.jpg', author: '是呀是只猫', category: '美妆', likeNum: 1457 },
        { id: 3, title: '短甲也能做的猫眼', content: '美甲雾面猫眼，光下流动，打理起来也省事', img: '../img/note3.jpg', avatar: '../img/avatar3.jpg', author: '爱吃芋泥的猫', category: '美妆', likeNum: 1320 },
        { id: 4, title: '早C晚A一个月记录', content: '皮肤状态稳定了不少，洗脸都顺滑，附产品清单', img: '../img/note4.jpg', avatar: '../img/avatar1.jpg', author: '大连本地宝', category: '美妆', likeNum: 1183 },
        { id: 5, title: '大连滨海路骑行路线', content: '从星海广场到老虎滩，全程大概两小时，风景很好', img: '../img/note1.jpg', avatar: '../img/avatar2.jpg', author: '林大宝', category: '旅行', likeNum: 964 },
        { id: 6, title: '宿舍党十分钟早餐', content: '一个鸡蛋一杯燕麦，配点水果，简单又不饿', img: '../img/note2.jpg', avatar: '../img/avatar3.jpg', author: '猫猫不吃鱼', category: '校园', likeNum: 872 }
    ];

    // 按分类/关键词过滤 + 本地分页，返回结构和接口一致
    function lj_demo_list(lj_opt) {
        var lj_o = lj_opt || {};
        var lj_cate = lj_o.category || '全部';
        var lj_kw = lj_o.keyword || '';
        var lj_filtered = LJ_DEMO_NOTES.filter(function (n) {
            var lj_ok_cate = lj_cate === '全部' || n.category === lj_cate;
            var lj_ok_kw = !lj_kw || (n.title + n.content + n.category).indexOf(lj_kw) >= 0;
            return lj_ok_cate && lj_ok_kw;
        });
        var lj_size = lj_o.pageSize || 6;
        var lj_page = lj_o.page || 1;
        var lj_start = (lj_page - 1) * lj_size;
        return {
            list: lj_filtered.slice(lj_start, lj_start + lj_size),
            total: lj_filtered.length,
            page: lj_page,
            pageSize: lj_size,
            totalPage: Math.max(1, Math.ceil(lj_filtered.length / lj_size))
        };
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

        /* 纯静态托管环境没有后端，直接返回失败信号交给页面兜底，避免发请求产生 404 */
        if (LJ_NO_API) {
            return Promise.reject(new Error('静态托管环境无后端接口'));
        }

        console.log('请求列表接口：' + lj_url);

        return fetch(lj_url)
            .then(function (lj_r) {
                // 静态托管下 /api 会返回 404 的 HTML，直接 json() 会抛错
                if (!lj_r.ok) throw new Error('HTTP ' + lj_r.status);
                return lj_r.json();
            })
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
        demo_list: lj_demo_list,
        card_html: lj_card_html,
        esc: lj_esc,
        footer: lj_footer
    };
})();