/*
 * 学号：24001010529 姓名：林洁 时间：2026-12-08
 * 文件说明：左侧抽屉菜单组件（首页与个人中心共用）
 *           数据驱动：菜单项写在 LJ_GROUPS 里，脚本自动生成 DOM 并绑定事件
 *           依赖：lj_icons.js（本地 SVG 雪碧图）、lj_drawer.css
 *           用法：页面引入本文件后，点顶部左侧的 ☰（.lj_header_menu 或 .lj_menu）即可打开
 *                 也可手动调用 window.lj_open_drawer() / window.lj_close_drawer()
 */
(function () {
    'use strict';

    //菜单分组：每组一张圆角卡片，组内多行；dot 为 true 时右侧显示小红点
    var LJ_GROUPS = [
        [
            { icon: 'lj-user-plus', text: '添加好友' }
        ],
        [
            { icon: 'lj-flash', text: '创作者中心', href: 'creator.html' }
        ],
        [
            { icon: 'lj-inbox', text: '我的草稿' },
            { icon: 'lj-clock', text: '浏览记录' },
            { icon: 'lj-download', text: '我的下载' }
        ],
        [
            { icon: 'lj-receipt', text: '订单' },
            { icon: 'lj-cart', text: '购物车', dot: true },
            { icon: 'lj-wallet', text: '钱包' }
        ],
        [
            { icon: 'lj-mini', text: '小程序' }
        ],
        [
            { icon: 'lj-leaf', text: '社区公约' }
        ]
    ];

    //底部三个圆形入口，href 为空表示暂未实现，点击给提示
    var LJ_TOOLS = [
        { icon: 'lj-scan', text: '扫一扫', href: '' },
        { icon: 'lj-headset', text: '帮助与客服', href: '' },
        { icon: 'lj-gear', text: '设置', href: 'settings.html' }
    ];

    //生成一行菜单，href 为空表示暂未实现，点击给提示
    function ljRowHtml(item) {
        return '<div class="lj_dr_row" data-lj-name="' + item.text + '" data-lj-href="' + (item.href || '') + '">' +
            '<svg class="lj_svg_icon"><use href="#' + item.icon + '"></use></svg>' +
            '<span class="lj_dr_text">' + item.text + '</span>' +
            (item.dot ? '<span class="lj_dr_dot"></span>' : '') +
            '</div>';
    }

    //生成底部一个圆形入口
    function ljToolHtml(item) {
        return '<div class="lj_dr_tool" data-lj-name="' + item.text + '" data-lj-href="' + item.href + '">' +
            '<span class="lj_dr_circle"><svg class="lj_svg_icon"><use href="#' + item.icon + '"></use></svg></span>' +
            '<span class="lj_dr_tool_txt">' + item.text + '</span>' +
            '</div>';
    }

    //拼整块抽屉
    function ljBuildHtml() {
        var ljGroups = LJ_GROUPS.map(function (ljGroup) {
            return '<div class="lj_dr_group">' + ljGroup.map(ljRowHtml).join('') + '</div>';
        }).join('');

        return '<div class="lj_drawer_mask" id="lj_drawer_mask"></div>' +
            '<aside class="lj_drawer" id="lj_drawer">' +
            '<div class="lj_dr_scroll">' + ljGroups + '</div>' +
            '<div class="lj_dr_tools">' + LJ_TOOLS.map(ljToolHtml).join('') + '</div>' +
            '</aside>';
    }

    //轻提示：同一时刻只保留一个
    function ljToast(ljMsg) {
        var ljOld = document.querySelector('.lj_dr_toast');
        if (ljOld) { ljOld.remove(); }
        var ljTip = document.createElement('div');
        ljTip.className = 'lj_dr_toast';
        ljTip.textContent = ljMsg;
        document.body.appendChild(ljTip);
        setTimeout(function () { ljTip.remove(); }, 1500);
    }

    function ljInit() {
        //插入抽屉结构
        var ljWrap = document.createElement('div');
        ljWrap.innerHTML = ljBuildHtml();
        while (ljWrap.firstChild) {
            document.body.insertBefore(ljWrap.firstChild, document.body.firstChild);
        }

        var ljDrawer = document.getElementById('lj_drawer');
        var ljMask = document.getElementById('lj_drawer_mask');

        //打开 / 关闭，挂到 window 上方便其它脚本调用
        window.lj_open_drawer = function () {
            ljDrawer.classList.add('show');
            ljMask.classList.add('show');
            document.body.style.overflow = 'hidden';
        };

        window.lj_close_drawer = function () {
            ljDrawer.classList.remove('show');
            ljMask.classList.remove('show');
            document.body.style.overflow = '';
        };

        //顶部左侧菜单按钮（首页用 lj_header_menu，个人中心用 lj_menu）
        document.querySelectorAll('.lj_header_menu, .lj_menu').forEach(function (ljBtn) {
            ljBtn.style.cursor = 'pointer';
            ljBtn.onclick = window.lj_open_drawer;
        });

        //点遮罩关闭
        ljMask.onclick = window.lj_close_drawer;

        //菜单行：有 href 的跳转，没有的给提示
        document.querySelectorAll('.lj_dr_row, .lj_dr_tool').forEach(function (ljItem) {
            ljItem.onclick = function () {
                var ljHref = ljItem.getAttribute('data-lj-href');
                if (ljHref) {
                    window.lj_close_drawer();
                    location.href = ljHref;
                } else {
                    ljToast(ljItem.getAttribute('data-lj-name') + ' 功能开发中');
                }
            };
        });
    }

    //脚本放在 body 末尾，直接执行；若放在 head 则等 DOM 就绪
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', ljInit);
    } else {
        ljInit();
    }
})();