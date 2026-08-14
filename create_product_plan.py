from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.style import WD_STYLE_TYPE

OUT = "/Users/etheraaa/Documents/ChatGPT/社交产品/梦境社交App产品方案.docx"

NAVY = "241B4B"
PURPLE = "6D4AFF"
INK = "20202A"
MUTED = "666675"
LIGHT = "F3F1FA"
LILAC = "E9E4FF"
WHITE = "FFFFFF"

def set_cell_shading(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = tcPr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tcPr.append(shd)
    shd.set(qn("w:fill"), fill)

def set_cell_margins(cell, top=100, start=130, bottom=100, end=130):
    tc = cell._tc
    tcPr = tc.get_or_add_tcPr()
    tcMar = tcPr.first_child_found_in("w:tcMar")
    if tcMar is None:
        tcMar = OxmlElement("w:tcMar")
        tcPr.append(tcMar)
    for m, v in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tcMar.find(qn(f"w:{m}"))
        if node is None:
            node = OxmlElement(f"w:{m}")
            tcMar.append(node)
        node.set(qn("w:w"), str(v))
        node.set(qn("w:type"), "dxa")

def set_cell_border(cell, color="D9D5E7", size="6"):
    tcPr = cell._tc.get_or_add_tcPr()
    borders = tcPr.first_child_found_in("w:tcBorders")
    if borders is None:
        borders = OxmlElement("w:tcBorders")
        tcPr.append(borders)
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        tag = "w:" + edge
        element = borders.find(qn(tag))
        if element is None:
            element = OxmlElement(tag)
            borders.append(element)
        element.set(qn("w:val"), "single")
        element.set(qn("w:sz"), size)
        element.set(qn("w:color"), color)

def set_run(run, size=11, color=INK, bold=False, font="STHeiti"):
    run.font.name = font
    run._element.rPr.rFonts.set(qn("w:eastAsia"), font)
    run._element.rPr.rFonts.set(qn("w:ascii"), font)
    run._element.rPr.rFonts.set(qn("w:hAnsi"), font)
    run.font.size = Pt(size)
    run.font.color.rgb = RGBColor.from_string(color)
    run.bold = bold

def style_para(p, before=0, after=6, line=1.15):
    p.paragraph_format.space_before = Pt(before)
    p.paragraph_format.space_after = Pt(after)
    p.paragraph_format.line_spacing = line

def add_para(doc, text="", size=11, color=INK, bold=False, before=0, after=6, align=None, style=None):
    p = doc.add_paragraph(style=style)
    if text:
        r = p.add_run(text)
        set_run(r, size=size, color=color, bold=bold)
    style_para(p, before, after)
    if align is not None:
        p.alignment = align
    return p

def add_label_para(doc, label, text):
    p = doc.add_paragraph()
    style_para(p, 0, 6)
    r = p.add_run(label + "  ")
    set_run(r, 10.5, PURPLE, True)
    r = p.add_run(text)
    set_run(r, 11, INK)
    return p

def add_heading(doc, text, level=1):
    p = doc.add_paragraph(style=f"Heading {level}")
    r = p.add_run(text)
    if level == 1:
        set_run(r, 16, NAVY, True)
        style_para(p, 18, 8, 1.05)
    elif level == 2:
        set_run(r, 13, PURPLE, True)
        style_para(p, 12, 6, 1.05)
    else:
        set_run(r, 11.5, NAVY, True)
        style_para(p, 8, 4, 1.05)
    return p

def add_callout(doc, title, text):
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    cell = table.cell(0, 0)
    cell.width = Inches(6.2)
    set_cell_shading(cell, LIGHT)
    set_cell_border(cell, LILAC, "10")
    set_cell_margins(cell, 150, 180, 150, 180)
    p = cell.paragraphs[0]
    style_para(p, 0, 4)
    r = p.add_run(title)
    set_run(r, 11, PURPLE, True)
    p = cell.add_paragraph()
    style_para(p, 0, 0, 1.15)
    r = p.add_run(text)
    set_run(r, 11, INK)
    add_para(doc, "", after=2)

def add_table(doc, headers, rows, widths):
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    for i, h in enumerate(headers):
        c = table.rows[0].cells[i]
        c.width = Inches(widths[i])
        set_cell_shading(c, NAVY)
        set_cell_border(c, NAVY, "6")
        set_cell_margins(c)
        c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        p = c.paragraphs[0]
        style_para(p, 0, 0, 1.0)
        r = p.add_run(h)
        set_run(r, 10, WHITE, True)
    for row in rows:
        cells = table.add_row().cells
        for i, value in enumerate(row):
            c = cells[i]
            c.width = Inches(widths[i])
            set_cell_shading(c, "FFFFFF" if len(table.rows) % 2 else "FAF9FD")
            set_cell_border(c)
            set_cell_margins(c)
            c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            p = c.paragraphs[0]
            style_para(p, 0, 0, 1.12)
            r = p.add_run(value)
            set_run(r, 9.5, INK)
    add_para(doc, "", after=2)
    return table

def setup_styles(doc):
    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = "STHeiti"
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), "STHeiti")
    normal.font.size = Pt(11)
    normal.font.color.rgb = RGBColor.from_string(INK)
    for level, size, color in [(1,16,NAVY),(2,13,PURPLE),(3,11.5,NAVY)]:
        s = styles[f"Heading {level}"]
        s.font.name = "STHeiti"
        s._element.rPr.rFonts.set(qn("w:eastAsia"), "STHeiti")
        s.font.size = Pt(size)
        s.font.bold = True
        s.font.color.rgb = RGBColor.from_string(color)

def add_footer(section):
    footer = section.footer
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    style_para(p, 0, 0, 1.0)
    r = p.add_run("DreamPass 梦渡  ·  产品方案")
    set_run(r, 8.5, MUTED)

def main():
    doc = Document()
    setup_styles(doc)
    sec = doc.sections[0]
    sec.top_margin = Inches(0.75)
    sec.bottom_margin = Inches(0.72)
    sec.left_margin = Inches(0.85)
    sec.right_margin = Inches(0.85)
    sec.header_distance = Inches(0.35)
    sec.footer_distance = Inches(0.35)
    add_footer(sec)

    # Cover / executive summary
    p = add_para(doc, "DREAMPASS  ·  产品方案", 10, PURPLE, True, after=20)
    p.paragraph_format.space_before = Pt(18)
    p = add_para(doc, "梦境社交 App", 30, NAVY, True, after=4)
    p = add_para(doc, "把无法留住的梦，变成可以保存、观看、分享和交流的梦境世界", 13, MUTED, after=28)
    add_callout(doc, "一句话定位", "一款以梦境为内容载体，以 AI 为创作工具，以梦境匹配为社交机制，以解梦为自我探索入口的社交产品。")
    add_label_para(doc, "产品名称", "DreamPass 梦渡（暂定名）")
    add_label_para(doc, "核心用户", "18—35 岁，喜欢表达、记录、视觉创作和轻社交的人群")
    add_label_para(doc, "核心闭环", "记录梦境 → AI 完善 → 生成图片 / 视频 → 发布或私藏 → 社区互动 → 梦境匹配")
    add_heading(doc, "方案摘要", 1)
    add_para(doc, "DreamPass 不只是一个梦境日记，也不只是一个 AI 图片生成工具。它希望把用户醒来后快速消失的梦，转化为可持续积累的个人内容资产，并通过相似梦境和不同结局，让用户在低压力的语境下认识彼此。", after=8)
    add_para(doc, "产品底部固定保留五个核心模块：社区、解梦、新建、消息、我的。本方案不改变这五个模块，而是对各模块的功能层级、用户路径、匹配机制和 MVP 范围进行完整定义。", after=12)

    add_heading(doc, "一、产品定位与设计原则", 1)
    add_label_para(doc, "产品使命", "让每一个梦都有机会被看见、被理解，也让拥有相似梦境的人更自然地相遇。")
    add_label_para(doc, "内容原则", "保留用户原始表达，AI 只做辅助完善；生成内容必须允许用户修改、拒绝或回到原文。")
    add_label_para(doc, "社交原则", "先通过梦境建立共同话题，再引导私信；避免直接把产品做成陌生人匹配或相亲式社交。")
    add_label_para(doc, "安全原则", "解梦只用于自我探索，不做医学或心理诊断；梦境默认私密，公开行为由用户主动确认。")

    add_heading(doc, "二、产品信息架构", 1)
    add_table(doc, ["底部模块", "核心职责", "关键结果"], [
        ("社区", "浏览梦境作品、点赞收藏评论、发现相似梦境、完成梦境匹配", "发现内容并认识同频用户"),
        ("解梦", "选择历史梦境，查看情绪、意象、叙事和现实关联分析", "理解自己的梦与近期状态"),
        ("新建", "记录文字、AI 扩写、生成图片、生成视频、发布设置", "完成一条完整梦境作品"),
        ("消息", "私信、匹配通知、点赞、收藏、评论和系统通知", "承接社区互动与关系建立"),
        ("我的", "梦境时间线、作品、私藏、解梦记录、账户和隐私管理", "沉淀个人梦境资产"),
    ], [1.0, 2.65, 2.85])

    add_heading(doc, "三、五个核心模块方案", 1)
    add_heading(doc, "1. 社区：发现梦，也发现人", 2)
    add_para(doc, "社区是内容消费和轻社交的主要入口。首页建议保持两种明确心智：用户可以先浏览别人创造的梦，也可以主动寻找和自己有关系的梦境。", after=6)
    add_label_para(doc, "频道结构", "推荐 / 关注 / 匹配。MVP 可以先上线推荐和匹配，关注作为后续增强。")
    add_label_para(doc, "内容形式", "梦境图文卡片、梦境视频卡片、纯文字梦境、梦境主题合集。")
    add_label_para(doc, "互动动作", "点赞、收藏、评论、分享、关注、我也梦见过、查看相似梦境。")
    add_label_para(doc, "核心差异", "在普通内容互动之外增加“我也梦见过”和“梦境回应”，让互动更贴近梦境语境。")
    add_heading(doc, "梦境匹配机制", 3)
    add_para(doc, "匹配不建议只用关键词相似度，而应同时分析场景、人物、事件、情绪、意象、叙事结构和结局。产品要展示匹配原因，而不是只展示一个冷冰冰的百分比。", after=6)
    add_callout(doc, "匹配卡片示例", "你们都在梦里寻找一座不存在的车站，但你登上了列车，而 TA 选择回头。你们的梦境拥有 78% 的相似片段。")
    add_label_para(doc, "匹配后的动作", "查看完整梦境、发送梦境回应、开始聊天、换一个匹配。建议先以梦境回应作为私信入口，降低陌生社交压力。")

    add_heading(doc, "2. 解梦：从解释梦，转向理解自己", 2)
    add_para(doc, "解梦模块不应给用户下绝对结论，而应提供有边界的、多角度的自我探索内容。", after=6)
    add_table(doc, ["分析层", "展示内容", "表达方式"], [
        ("梦境摘要", "用一句话概括梦境主题", "这可能是一场关于寻找新方向的梦"),
        ("关键词", "场景、人物、事件、物件", "城市 / 夜晚 / 门 / 迷路"),
        ("情绪分析", "恐惧、孤独、好奇、释然等", "情绪标签、波形或雷达图"),
        ("象征意象", "解释常见意象的可能关联", "可能代表选择、转变或未知感"),
        ("现实关联", "帮助用户联想到近期生活", "最近是否正在面对一个重要选择？"),
        ("温和建议", "提供可执行的自我照顾建议", "记录压力来源，必要时寻求专业帮助"),
    ], [1.25, 2.45, 2.8])
    add_para(doc, "页面底部固定显示安全提示：解梦内容仅用于自我探索，不构成医学、心理或其他专业诊断。", size=10, color=MUTED, after=10)

    add_heading(doc, "3. 新建：完成一条梦境作品", 2)
    add_para(doc, "新建是产品的核心创作入口，应通过分阶段流程让用户逐步完成，而不是一次展示所有 AI 能力。", after=6)
    add_table(doc, ["阶段", "用户操作", "系统反馈"], [
        ("记录", "文字、语音或关键词输入梦境", "保留原始记录并提示场景 / 人物 / 结局 / 情绪"),
        ("完善", "选择直接保存或使用 AI 扩写", "提供诗意、细节、电影旁白、短篇故事等版本"),
        ("确认", "修改、接受或回到原文", "明确标注 AI 生成内容，用户确认后才进入下一步"),
        ("成像", "选择超现实、水彩、胶卷暗调等风格", "生成梦境图片并允许重新生成"),
        ("成片", "选择时长、镜头效果和声音", "由图片生成轻量动态视频"),
        ("发布", "设置公开、私密、匿名和互动权限", "保存至个人时间线或发布至社区"),
    ], [0.9, 2.55, 3.05])
    add_label_para(doc, "MVP 处理方式", "第一版可使用模拟生成结果和预置风格，不影响整体交互验证；真实生成服务作为后续接入能力。")

    add_heading(doc, "4. 消息：承接互动与关系", 2)
    add_para(doc, "消息模块遵循常见社交产品心智，但增加梦境产品专属的通知文案和回应入口。", after=6)
    add_label_para(doc, "消息分类", "私信、匹配、点赞、收藏、评论、系统通知。")
    add_label_para(doc, "特色通知", "有人发现你们的梦境拥有相似结局；你和某位用户匹配成功；有人回应了你的梦境。")
    add_label_para(doc, "快捷回应", "你的结局和我的很不一样 / 我也梦见过类似的地方 / 这个梦让我想起了…… / 你醒来后是什么感觉？")

    add_heading(doc, "5. 我的：管理个人梦境资产", 2)
    add_para(doc, "我的页面不是普通个人中心，而是用户长期积累的梦境档案馆。核心应围绕梦境时间线组织内容。", after=6)
    add_label_para(doc, "个人信息", "头像、昵称、梦境数量、获赞数量、匹配数量、连续记录天数。")
    add_label_para(doc, "内容管理", "我的梦境、我的作品、私藏梦境、草稿箱、生成中的内容、解梦记录。")
    add_label_para(doc, "时间线", "按月份和日期排序，展示标题、封面、类型、情绪标签、公开状态以及是否已生成图片 / 视频。")
    add_label_para(doc, "隐私管理", "默认私密、匿名发布、关闭匹配、关闭评论、一键删除和原始文字保护。")

    add_heading(doc, "四、关键用户流程", 1)
    add_heading(doc, "首次使用流程", 2)
    add_para(doc, "启动页 → 设置昵称和头像 → 选择梦境偏好 → 记录第一个梦 → 生成梦境卡片 → 选择私藏或发布 → 推荐相似梦境。", after=8)
    add_heading(doc, "日常使用流程", 2)
    add_para(doc, "早上打开 App → 快速记录刚刚的梦 → AI 帮助整理 → 生成一张梦境图 → 保存或发布 → 查看相似梦境 → 与匹配用户交流。", after=8)
    add_heading(doc, "梦境创作流程", 2)
    add_para(doc, "输入梦境 → 选择保存或 AI 扩写 → 用户确认文字 → 选择图像风格 → 生成图片 → 选择是否生成视频 → 设置发布权限 → 完成作品。", after=12)

    add_heading(doc, "五、MVP 版本范围", 1)
    add_para(doc, "MVP 的目标不是一次实现完整的 AI 生产能力，而是验证三个问题：用户是否愿意持续记录梦；用户是否愿意把梦做成作品；梦境是否能自然触发人与人之间的交流。", after=8)
    add_table(doc, ["优先级", "功能范围", "验证目标"], [
        ("P0", "五个 Tab、文字记录、本地时间线、模拟 AI 扩写、模拟图片结果", "验证核心创作闭环"),
        ("P0", "社区卡片、点赞、收藏、评论、梦境匹配卡片", "验证内容互动和社交动机"),
        ("P0", "基础解梦报告、消息列表、个人资料和隐私设置", "验证产品完整度和安全边界"),
        ("P1", "真实图片生成、语音记录、视频动态化、关注体系", "提高创作质量和留存"),
        ("P2", "多人共创、梦境接龙、主题活动、睡眠设备接入", "形成长期生态和商业延展"),
    ], [0.8, 3.1, 2.6])

    add_heading(doc, "六、核心指标建议", 1)
    add_table(doc, ["阶段", "指标", "意义"], [
        ("首次体验", "首条梦境完成率", "用户是否理解并完成核心价值"),
        ("创作", "文字到图片转化率", "AI 创作链路是否有吸引力"),
        ("内容", "梦境发布率、收藏率、评论率", "梦境是否具备社交内容价值"),
        ("匹配", "匹配点击率、回应率、有效对话率", "梦境匹配是否真正促进交流"),
        ("留存", "次日 / 七日记录率", "用户是否形成记录习惯"),
        ("安全", "举报率、屏蔽率、隐私设置使用率", "社区质量和风险控制"),
    ], [1.1, 2.4, 3.0])

    add_heading(doc, "七、风险与边界", 1)
    add_label_para(doc, "心理安全", "避免“你一定存在某种心理问题”等确定性判断，使用可能性语言，并在强烈噩梦、持续失眠等场景下给出专业求助提示。")
    add_label_para(doc, "隐私安全", "梦境属于高私密内容，默认私密；公开原始文字、允许匹配和允许评论都必须由用户主动确认。")
    add_label_para(doc, "AI 失真", "始终保留原始记录，支持原文与 AI 版本对照；不得在扩写时加入用户没有表达的重大人物、事件或情绪结论。")
    add_label_para(doc, "社交骚扰", "陌生人聊天建议经过梦境回应或匹配确认，支持拉黑、举报、关闭私信和关闭匹配。")
    add_label_para(doc, "内容版权", "明确图片和视频生成内容的使用权、公开范围以及用户删除后的处理规则。")

    add_heading(doc, "八、产品总结", 1)
    add_callout(doc, "最终产品定义", "DreamPass 是一个可以把梦保存下来，并在梦里遇见别人的社交空间。")
    add_para(doc, "产品的第一阶段重点不是堆叠复杂功能，而是把“记录一个梦—生成一件作品—遇见一个相关的人”这条路径做得顺畅、有氛围、有安全感。只要这条闭环成立，后续的 AI 视频、多人共创、梦境活动和睡眠数据都可以自然延展。", after=8)

    doc.save(OUT)
    print(OUT)

if __name__ == "__main__":
    main()
